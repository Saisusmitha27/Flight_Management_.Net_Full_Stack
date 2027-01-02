using System.ComponentModel.DataAnnotations;

namespace Flight_backend.DTOs;

public class SeatAssignmentRequestDto
{
    [Range(1, int.MaxValue)]
    public int SeatId { get; set; }

    [Range(1, 9)]
    public int PassengerNumber { get; set; }
}
