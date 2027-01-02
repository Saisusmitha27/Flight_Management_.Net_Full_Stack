namespace Flight_backend.Models;

public class Flight
{
    public int FlightId { get; set; }

    public string FlightNumber { get; set; } = string.Empty;

    public string Source { get; set; } = string.Empty;

    public string Destination { get; set; } = string.Empty;

    public DateTime DepartureTime { get; set; }

    public DateTime ArrivalTime { get; set; }

    public decimal Price { get; set; }

    public int AvailableSeats { get; set; }
}
