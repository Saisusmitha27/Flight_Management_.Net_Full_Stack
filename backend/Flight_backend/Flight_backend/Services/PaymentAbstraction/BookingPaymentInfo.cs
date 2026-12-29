namespace Flight_backend.Services.PaymentAbstraction
{
    public class BookingPaymentInfo
    {
        public int BookingId { get; set; }
        public string BookingReference { get; set; } = string.Empty;
        public int UserId { get; set; }
        public decimal TotalAmount { get; set; }
        public string BookingStatus { get; set; } = string.Empty;
    }
}
