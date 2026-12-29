using Flight_backend.DTOs.Payment;

namespace Flight_backend.Services.Interfaces
{
    public interface IPaymentService
    {
        Task<CreatePaymentOrderResponseDto> CreateOrderAsync(
            int userId,
            CreatePaymentOrderRequestDto request
        );

        Task<VerifyPaymentResponseDto> VerifyPaymentAsync(
            int userId,
            VerifyPaymentRequestDto request
        );

        Task<PaymentStatusDto> MarkPaymentFailedAsync(
            int userId,
            int bookingId
        );
    }
}
