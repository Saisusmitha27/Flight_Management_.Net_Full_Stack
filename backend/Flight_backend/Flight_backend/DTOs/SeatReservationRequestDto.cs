using System.ComponentModel.DataAnnotations;

namespace Flight_backend.DTOs;

public class SeatReservationRequestDto
{
    [Range(1, int.MaxValue)]
    public int FlightId { get; set; }

    [Required]
    [MinLength(1)]
    [MaxLength(9)]
    public List<SeatAssignmentRequestDto> Assignments { get; set; } = [];
}
