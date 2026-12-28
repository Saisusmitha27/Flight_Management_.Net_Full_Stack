using Microsoft.EntityFrameworkCore;
using Flight_backend.Models;
namespace Flight_backend.Data
{
    public class AppDbContext : DbContext
    {
        public AppDbContext(DbContextOptions<AppDbContext> options) : base(options)
        {

        }

        public DbSet<User> Users { get; set; }
        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);

            modelBuilder.Entity<User>()
                       .Property(u => u.CreatedAt)
                       .HasDefaultValueSql("GETUTCDATE()");

            modelBuilder.Entity<User>()
                        .Property(u => u.Role)
                        .HasDefaultValue("Customer");


        }

    }
}
