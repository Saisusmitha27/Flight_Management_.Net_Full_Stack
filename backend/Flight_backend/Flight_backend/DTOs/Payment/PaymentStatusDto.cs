namespace Flight_backend.DTOs.Payment
{
    public class PaymentStatusDto
    {
        public int BookingId { get; set; }
        public string PaymentStatus { get; set; } = string.Empty;
        public decimal Amount { get; set; }
    }
}
