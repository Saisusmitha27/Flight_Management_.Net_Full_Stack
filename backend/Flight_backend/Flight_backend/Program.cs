using Flight_backend.Configuration;
using Flight_backend.Data;
using Flight_backend.Models;
using Flight_backend.Services;
using Flight_backend.Services.Interfaces;
using Flight_backend.Services.PaymentAbstraction;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi;
using System.Security.Claims;
using System.Text;
namespace Flight_backend
{
    public class Program
    {
        public static async Task Main(string[] args)
        {
            var builder = WebApplication.CreateBuilder(args);

            // Add services to the container.

            builder.Services.AddControllers();

            builder.Services.AddDbContext<AppDbContext>(options =>
                options.UseSqlServer(
                    builder.Configuration.GetConnectionString("DefaultConnection")));

            builder.Services.AddScoped<IPasswordHasher<User>, PasswordHasher<User>>();

           
            builder.Services.AddScoped<IAuthService, AuthService>();
            builder.Services.AddScoped<IJwtService, JwtService>();
            builder.Services.AddScoped<IPaymentService,PaymentService>();
            builder.Services.AddHttpClient<IRazorpayService, RazorpayService>();
            builder.Services.AddSingleton<IBookingPaymentGateway,LocalBookingPaymentGateway>();

            builder.Services.AddScoped<IFlightSearchService, FlightSearchService>();
            builder.Services.AddScoped<SeatService>();
            builder.Services.AddScoped<ISeatService>(services =>
                services.GetRequiredService<SeatService>());
            builder.Services.AddScoped<ISeatBookingIntegration>(services =>
                services.GetRequiredService<SeatService>());

            builder.Services.Configure<RazorpaySettings>(builder.Configuration.GetSection("Razorpay"));


            builder.Services.AddEndpointsApiExplorer();
            builder.Services.AddSwaggerGen(options =>
            {
                options.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
                {
                    Name = "Authorization",
                    Type = SecuritySchemeType.Http,
                    Scheme = "bearer",
                    BearerFormat = "JWT",
                    In = ParameterLocation.Header,
                    Description = "Enter your JWT token."
                });

                options.AddSecurityRequirement(document =>
                    new OpenApiSecurityRequirement
                    {
                        [new OpenApiSecuritySchemeReference("Bearer", document)] = []
                    });
            });

            builder.Services.AddCors(options =>
            {
                options.AddPolicy("AllowAngular", policy =>
                {
                    policy
                        .WithOrigins("http://localhost:4200", "http://127.0.0.1:4200")
                        .AllowAnyHeader()
                        .AllowAnyMethod();
                });
            });

            //JWT Authetication
            var jwtSettings = builder.Configuration.GetSection("Jwt");

            var secretKey = jwtSettings["Key"]
                ?? throw new InvalidOperationException("JWT key is missing.");

            builder.Services
                .AddAuthentication(options =>
                {
                    options.DefaultAuthenticateScheme =
                        JwtBearerDefaults.AuthenticationScheme;

                    options.DefaultChallengeScheme =
                        JwtBearerDefaults.AuthenticationScheme;
                })
                .AddJwtBearer(options =>
                {
                    options.TokenValidationParameters =
                        new TokenValidationParameters
                        {
                            ValidateIssuer = true,
                            ValidateAudience = true,
                            ValidateLifetime = true,
                            ValidateIssuerSigningKey = true,

                            ValidIssuer = jwtSettings["Issuer"],
                            ValidAudience = jwtSettings["Audience"],

                            IssuerSigningKey = new SymmetricSecurityKey(
                                Encoding.UTF8.GetBytes(secretKey)),

                            NameClaimType = ClaimTypes.Name,
                            RoleClaimType = ClaimTypes.Role,

                            ClockSkew = TimeSpan.Zero
                        };
                });

            builder.Services.AddAuthorization();

            

            var app = builder.Build();

            app.UseCors("AllowAngular");


            await AdminSeeder.SeedAdminAsync(
               app.Services,
              app.Configuration
             );

            if (app.Environment.IsDevelopment())
            {
                app.UseSwagger();
                app.UseSwaggerUI();
            }

            // Configure the HTTP request pipeline.

            if (!app.Environment.IsDevelopment())
            {
                app.UseHttpsRedirection();
            }

            app.UseAuthentication();

            app.UseAuthorization();


            app.MapControllers();

            app.Run();
        }
    }
}
