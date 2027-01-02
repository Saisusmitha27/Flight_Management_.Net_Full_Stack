using System.ComponentModel.DataAnnotations;

namespace Flight_backend.DTOs;

public class UpdateSeatSelectionRequestDto
{
    [Required]
    [MaxLength(9)]
    public List<SeatAssignmentRequestDto> Assignments { get; set; } = [];
}
