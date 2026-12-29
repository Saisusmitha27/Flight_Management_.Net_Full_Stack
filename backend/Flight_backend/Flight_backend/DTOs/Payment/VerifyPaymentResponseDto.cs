namespace Flight_backend.DTOs.Payment
{
    public class VerifyPaymentResponseDto
    {
        public int PaymentId { get; set; }
        public int BookingId { get; set; }
        public string BookingReference { get; set; } = string.Empty;
        public string PaymentStatus { get; set; } = string.Empty;
        public string BookingStatus { get; set; } = string.Empty;
        public string RazorpayPaymentId { get; set; } = string.Empty;
    }
}
