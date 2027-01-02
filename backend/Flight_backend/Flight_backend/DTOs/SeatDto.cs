namespace Flight_backend.DTOs;

public class SeatDto
{
    public int Id { get; set; }

    public int FlightId { get; set; }

    public string SeatNumber { get; set; } = string.Empty;

    public int RowNumber { get; set; }

    public int ColumnNumber { get; set; }

    public string ColumnLabel { get; set; } = string.Empty;

    public string Category { get; set; } = string.Empty;

    public decimal Price { get; set; }

    public string Status { get; set; } = string.Empty;

    public int? PassengerNumber { get; set; }
}
