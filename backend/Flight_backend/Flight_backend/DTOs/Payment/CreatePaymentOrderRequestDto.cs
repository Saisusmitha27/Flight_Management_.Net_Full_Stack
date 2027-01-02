using System.ComponentModel.DataAnnotations;

namespace Flight_backend.DTOs.Payment
{
    public class CreatePaymentOrderRequestDto
    {

        [Required]
        public int BookingId { get; set; }
    }
}
