namespace Flight_backend.DTOs;

public class SeatReservationDto
{
    public Guid ReservationId { get; set; }

    public int FlightId { get; set; }

    public DateTime ExpiresAtUtc { get; set; }

    public decimal TotalPrice { get; set; }

    public List<SeatReservationAssignmentDto> Assignments { get; set; } = [];
}

public class SeatReservationAssignmentDto
{
    public int SeatId { get; set; }

    public string SeatNumber { get; set; } = string.Empty;

    public int PassengerNumber { get; set; }

    public string Category { get; set; } = string.Empty;

    public decimal Price { get; set; }
}
