using System.ComponentModel.DataAnnotations;

namespace Flight_backend.DTOs.Payment
{
    public class VerifyPaymentRequestDto
    {
        [Required]
        public int BookingId { get; set; }

        [Required]
        public string RazorpayOrderId { get; set; } = string.Empty;

        [Required]
        public string RazorpayPaymentId { get; set; } = string.Empty;

        [Required]
        public string RazorpaySignature { get; set; } = string.Empty;
    }
}
