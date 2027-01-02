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
        public DbSet<Payment> Payments { get; set; }
        public DbSet<Flight> Flights { get; set; }
        public DbSet<Seat> Seats { get; set; }
        public DbSet<SeatReservation> SeatReservations { get; set; }

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);

            modelBuilder.Entity<User>()
                       .Property(u => u.CreatedAt)
                       .HasDefaultValueSql("GETUTCDATE()");

            modelBuilder.Entity<User>()
                        .Property(u => u.Role)
                        .HasDefaultValue("Customer");

            modelBuilder.Entity<Payment>()
                       .HasIndex(p => p.RazorpayOrderId);

            modelBuilder.Entity<Payment>()
                .Property(p => p.PaymentDate)
                .HasDefaultValueSql("GETUTCDATE()");

            modelBuilder.Entity<Flight>(entity =>
            {
                entity.ToTable("Flights", table => table.ExcludeFromMigrations());
                entity.HasKey(flight => flight.FlightId);
                entity.Property(flight => flight.Price).HasPrecision(18, 2);
            });

            modelBuilder.Entity<Seat>()
                .HasIndex(seat => new { seat.FlightId, seat.SeatNumber })
                .IsUnique();

            modelBuilder.Entity<Seat>()
                .Property(seat => seat.Price)
                .HasPrecision(18, 2);

            modelBuilder.Entity<Seat>()
                .Property(seat => seat.RowVersion)
                .IsRowVersion();

            modelBuilder.Entity<Seat>()
                .HasOne<SeatReservation>()
                .WithMany()
                .HasForeignKey(seat => seat.ReservationId)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<SeatReservation>()
                .Property(reservation => reservation.RowVersion)
                .IsRowVersion();
        }

    }
}
