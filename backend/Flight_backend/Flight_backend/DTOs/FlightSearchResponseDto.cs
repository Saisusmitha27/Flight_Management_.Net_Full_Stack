using System.ComponentModel.DataAnnotations;

namespace Flight_backend.DTOs
{
    public class FlightSearchResponseDto
    {
        [Range(1, int.MaxValue)]
        public int FlightId { get; set; }

        [Required]
        public string FlightNumber { get; set; } = string.Empty;

        [Required]
        public string Source { get; set; } = string.Empty;

        [Required]
        public string Destination { get; set; } = string.Empty;

        [DataType(DataType.DateTime)]
        public DateTime DepartureTime { get; set; }

        [DataType(DataType.DateTime)]
        public DateTime ArrivalTime { get; set; }

        [Range(typeof(decimal), "0", "79228162514264337593543950335")]
        public decimal Price { get; set; }

        [Range(0, int.MaxValue)]
        public int AvailableSeats { get; set; }
    }
}
