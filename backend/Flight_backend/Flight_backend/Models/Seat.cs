namespace Flight_backend.Models;

public enum SeatCategory
{
    Economy,
    PremiumEconomy,
    Business
}

public enum SeatStatus
{
    Available,
    Reserved,
    Booked
}

public class Seat
{
    public int Id { get; set; }

    public int FlightId { get; set; }

    public string SeatNumber { get; set; } = string.Empty;

    public int RowNumber { get; set; }

    public int ColumnNumber { get; set; }

    public string ColumnLabel { get; set; } = string.Empty;

    public SeatCategory Category { get; set; }

    public decimal Price { get; set; }

    public SeatStatus Status { get; set; } = SeatStatus.Available;

    public Guid? ReservationId { get; set; }

    public int? PassengerNumber { get; set; }

    public DateTime? ReservedUntilUtc { get; set; }

    public byte[] RowVersion { get; set; } = [];
}
