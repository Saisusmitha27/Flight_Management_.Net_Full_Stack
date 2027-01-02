using Flight_backend.Models;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace Flight_backend.Data
{
    public class AdminSeeder
    {
        public static async Task SeedAdminAsync(
            IServiceProvider serviceProvider,
            IConfiguration configuration)
        {
            using var scope = serviceProvider.CreateScope();

            var context = scope.ServiceProvider
                .GetRequiredService<AppDbContext>();
            var logger = scope.ServiceProvider
                .GetRequiredService<ILogger<AdminSeeder>>();

            var usersTableExists = await context.Database
                .SqlQueryRaw<int>("SELECT CASE WHEN OBJECT_ID(N'dbo.Users', N'U') IS NULL THEN 0 ELSE 1 END AS [Value]")
                .SingleAsync();
            if (usersTableExists == 0)
            {
                logger.LogError("Admin seeding was skipped because dbo.Users does not exist in the configured database. Apply the reviewed authentication schema before using authentication endpoints.");
                return;
            }

            var passwordHasher = scope.ServiceProvider
                .GetRequiredService<IPasswordHasher<User>>();

            var adminAccounts = configuration
                .GetSection("AdminAccounts")
                .GetChildren();

            int createdCount = 0;

            foreach (var account in adminAccounts)
            {
                var email = account["Email"]?.Trim().ToLowerInvariant();

                if (string.IsNullOrWhiteSpace(email))
                    continue;

                var existingUser = await context.Users
                    .FirstOrDefaultAsync(u => u.Email == email);

                if (existingUser != null)
                    continue;

                var admin = new User
                {
                    FullName = account["FullName"]!,
                    Email = email,
                    PhoneNumber = account["PhoneNumber"]!,
                    Role = "Admin",
                    CreatedAt = DateTime.UtcNow
                };

                var password = account["Password"]!;

                admin.PasswordHash = passwordHasher
                    .HashPassword(admin, password);

                context.Users.Add(admin);
                createdCount++;
            }

            if (createdCount > 0)
            {
                await context.SaveChangesAsync();
            }

            Console.WriteLine($"{createdCount} admin(s) created.");
        }
    }
}