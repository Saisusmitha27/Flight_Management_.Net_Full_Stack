
using System.Text.Json;

namespace Flight_backend.Services.Interfaces
{
    public interface IRazorpayService
    {
        Task<string> CreateOrderAsync(
            long amountInPaise,
            string currency,
            string receipt
        );

        bool VerifyPaymentSignature(
            string orderId,
            string paymentId,
            string signature
        );

        Task<JsonDocument> FetchPaymentAsync(
            string paymentId
        );
    }
}
