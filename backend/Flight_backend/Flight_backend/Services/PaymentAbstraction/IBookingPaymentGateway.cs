namespace Flight_backend.Services.PaymentAbstraction
{
    public interface IBookingPaymentGateway
    {
        Task<BookingPaymentInfo?> GetBookingForPaymentAsync(
            int bookingId,
            int userId);

        Task<string> ConfirmBookingPaymentAsync(
            int bookingId,
            int userId);

        Task<string> FailBookingPaymentAsync(
            int bookingId,
            int userId);
    }
}
