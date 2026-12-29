
using Flight_backend.Configuration;
using Flight_backend.Services.Interfaces;
using Microsoft.Extensions.Options;
using System.Net.Http.Headers;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;

namespace Flight_backend.Services
{
    public class RazorpayService : IRazorpayService
    {
        private readonly HttpClient _httpClient;
        private readonly RazorpaySettings _razorpaySettings;

        public RazorpayService(
            HttpClient httpClient,
            IOptions<RazorpaySettings> razorpayOptions)
        {
            _httpClient = httpClient;
            _razorpaySettings = razorpayOptions.Value;
        }

        // Creates an order in Razorpay
        public async Task<string> CreateOrderAsync(
            long amountInPaise,
            string currency,
            string receipt)
        {
            if (string.IsNullOrWhiteSpace(_razorpaySettings.KeyId) ||
                string.IsNullOrWhiteSpace(_razorpaySettings.KeySecret))
            {
                throw new InvalidOperationException(
                    "Razorpay credentials are not configured.");
            }

            var credentials = Convert.ToBase64String(
                Encoding.UTF8.GetBytes(
                    $"{_razorpaySettings.KeyId}:{_razorpaySettings.KeySecret}"
                ));

            using var request = new HttpRequestMessage(
                HttpMethod.Post,
                "https://api.razorpay.com/v1/orders"
            );

            request.Headers.Authorization =
                new AuthenticationHeaderValue("Basic", credentials);

            var orderData = new
            {
                amount = amountInPaise,
                currency = currency,
                receipt = receipt
            };

            request.Content = new StringContent(
                JsonSerializer.Serialize(orderData),
                Encoding.UTF8,
                "application/json"
            );

            using var response = await _httpClient.SendAsync(request);

            var responseContent =
                await response.Content.ReadAsStringAsync();

            if (!response.IsSuccessStatusCode)
            {
                throw new InvalidOperationException(
                    $"Razorpay order creation failed: {responseContent}");
            }

            using var jsonDocument =
                JsonDocument.Parse(responseContent);

            if (!jsonDocument.RootElement.TryGetProperty(
                    "id", out var orderIdElement))
            {
                throw new InvalidOperationException(
                    "Razorpay did not return an order ID.");
            }

            return orderIdElement.GetString()
                ?? throw new InvalidOperationException(
                    "Razorpay returned an empty order ID.");
        }

        // Verifies Razorpay payment signature
        public bool VerifyPaymentSignature(
            string orderId,
            string paymentId,
            string signature)
        {
            if (string.IsNullOrWhiteSpace(orderId) ||
                string.IsNullOrWhiteSpace(paymentId) ||
                string.IsNullOrWhiteSpace(signature) ||
                string.IsNullOrWhiteSpace(_razorpaySettings.KeySecret))
            {
                return false;
            }

            var payload = $"{orderId}|{paymentId}";

            using var hmac = new HMACSHA256(
                Encoding.UTF8.GetBytes(_razorpaySettings.KeySecret)
            );

            var expectedHash = hmac.ComputeHash(
                Encoding.UTF8.GetBytes(payload)
            );

            try
            {
                var receivedHash = Convert.FromHexString(signature);

                return receivedHash.Length == expectedHash.Length &&
                       CryptographicOperations.FixedTimeEquals(
                           expectedHash,
                           receivedHash
                       );
            }
            catch (FormatException)
            {
                return false;
            }
        }

        // Fetches actual payment details from Razorpay
        public async Task<JsonDocument> FetchPaymentAsync(
            string paymentId)
        {
            if (string.IsNullOrWhiteSpace(paymentId))
            {
                throw new ArgumentException(
                    "Payment ID cannot be empty.",
                    nameof(paymentId));
            }

            if (string.IsNullOrWhiteSpace(_razorpaySettings.KeyId) ||
                string.IsNullOrWhiteSpace(_razorpaySettings.KeySecret))
            {
                throw new InvalidOperationException(
                    "Razorpay credentials are not configured.");
            }

            var credentials = Convert.ToBase64String(
                Encoding.UTF8.GetBytes(
                    $"{_razorpaySettings.KeyId}:{_razorpaySettings.KeySecret}"
                ));

            using var request = new HttpRequestMessage(
                HttpMethod.Get,
                $"https://api.razorpay.com/v1/payments/{Uri.EscapeDataString(paymentId)}"
            );

            request.Headers.Authorization =
                new AuthenticationHeaderValue("Basic", credentials);

            using var response = await _httpClient.SendAsync(request);

            var responseContent =
                await response.Content.ReadAsStringAsync();

            if (!response.IsSuccessStatusCode)
            {
                throw new InvalidOperationException(
                    $"Failed to fetch Razorpay payment: {responseContent}");
            }

            return JsonDocument.Parse(responseContent);
        }
    }
}
