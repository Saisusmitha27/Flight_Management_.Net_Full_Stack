using System.ComponentModel.DataAnnotations;

namespace Flight_backend.DTOs
{
    public class FlightSearchRequestDto
    {
        [Required]
        public string Source { get; set; } = string.Empty;

        [Required]
        public string Destination { get; set; } = string.Empty;

        [Required]
        [DataType(DataType.Date)]
        public DateTime DepartureDate { get; set; }

        [Range(1, 9)]
        public int Passengers { get; set; }
    }
}
