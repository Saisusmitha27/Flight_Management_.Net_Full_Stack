namespace Flight_backend.Models;

public enum SeatReservationStatus
{
    Active,
    Confirmed
}

public class SeatReservation
{
    public Guid Id { get; set; }

    public int FlightId { get; set; }

    public DateTime CreatedAtUtc { get; set; }

    public DateTime ExpiresAtUtc { get; set; }

    public SeatReservationStatus Status { get; set; } = SeatReservationStatus.Active;

    public int? BookingId { get; set; }

    public byte[] RowVersion { get; set; } = [];
}
