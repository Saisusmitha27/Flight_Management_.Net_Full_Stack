
using Flight_backend.Configuration;
using Flight_backend.Data;
using Flight_backend.DTOs.Payment;
using Flight_backend.Models;
using Microsoft.EntityFrameworkCore;
using Flight_backend.Services.Interfaces;
using Flight_backend.Services.PaymentAbstraction;
using Microsoft.Extensions.Options;

namespace Flight_backend.Services
{
    public class PaymentService : IPaymentService
    {
        private readonly AppDbContext _context;
        private readonly IRazorpayService _razorpayService;

        // TEMPORARY LOCAL TESTING DEPENDENCY
        // During integration, replace this with the actual Booking service.
        private readonly IBookingPaymentGateway _bookingGateway;

        private readonly RazorpaySettings _razorpaySettings;

        // TEMPORARY LOCAL TESTING CONSTRUCTOR
        // Uses LocalBookingPaymentGateway to test Payment independently.
        //
        // DURING INTEGRATION:
        // Replace IBookingPaymentGateway with the actual Booking service
        // dependency agreed upon by the team.
        //
        // Example (adapt to the actual Booking service interface):
        //
        // private readonly IBookingService _bookingService;
        //
        // public PaymentService(
        //     AppDbContext context,
        //     IRazorpayService razorpayService,
        //     IBookingService bookingService,
        //     IOptions<RazorpaySettings> razorpayOptions)
        // {
        //     _context = context;
        //     _razorpayService = razorpayService;
        //     _bookingService = bookingService;
        //     _razorpaySettings = razorpayOptions.Value;
        // }

        public PaymentService(
            AppDbContext context,
            IRazorpayService razorpayService,
            IBookingPaymentGateway bookingGateway,
            IOptions<RazorpaySettings> razorpayOptions)
        {
            _context = context;
            _razorpayService = razorpayService;
            _bookingGateway = bookingGateway;
            _razorpaySettings = razorpayOptions.Value;
        }

        // CREATE PAYMENT ORDER
        public async Task<CreatePaymentOrderResponseDto> CreateOrderAsync(
            int userId,
            CreatePaymentOrderRequestDto request)
        {
            // TEMPORARY LOCAL TESTING:
            // Replace this with the actual Booking service call during integration.
            var booking =
                await _bookingGateway.GetBookingForPaymentAsync(
                    request.BookingId, userId);

            if (booking == null)
                throw new KeyNotFoundException("Booking not found.");

            if (booking.BookingStatus != "Pending")
                throw new InvalidOperationException(
                    "Booking is not eligible for payment.");

            if (booking.TotalAmount <= 0)
                throw new InvalidOperationException(
                    "Invalid booking amount.");

            bool alreadyPaid = await _context.Payments.AnyAsync(
                p => p.BookingId == request.BookingId &&
                     p.PaymentStatus == "Successful");

            if (alreadyPaid)
                throw new InvalidOperationException(
                    "Booking is already paid.");

            long amountInPaise = checked(
                (long)decimal.Round(
                    booking.TotalAmount * 100m,
                    0,
                    MidpointRounding.AwayFromZero));

            const string currency = "INR";

            string orderId =
                await _razorpayService.CreateOrderAsync(
                    amountInPaise,
                    currency,
                    booking.BookingReference);

            var payment = new Payment
            {
                BookingId = booking.BookingId,
                RazorpayOrderId = orderId,
                Amount = booking.TotalAmount,
                Currency = currency,
                PaymentStatus = "Pending",
                PaymentDate = DateTime.UtcNow
            };

            _context.Payments.Add(payment);
            await _context.SaveChangesAsync();

            return new CreatePaymentOrderResponseDto
            {
                PaymentId = payment.PaymentId,
                BookingId = payment.BookingId,
                RazorpayOrderId = payment.RazorpayOrderId,
                RazorpayKeyId = _razorpaySettings.KeyId,
                Amount = payment.Amount,
                AmountInPaise = amountInPaise,
                Currency = payment.Currency
            };
        }

        // VERIFY PAYMENT
        public async Task<VerifyPaymentResponseDto> VerifyPaymentAsync(
            int userId,
            VerifyPaymentRequestDto request)
        {
            // TEMPORARY LOCAL TESTING:
            // Replace with the actual Booking service call during integration.
            var booking =
                await _bookingGateway.GetBookingForPaymentAsync(
                    request.BookingId, userId);

            if (booking == null)
                throw new KeyNotFoundException("Booking not found.");

            var payment = await _context.Payments.FirstOrDefaultAsync(
                p => p.BookingId == request.BookingId &&
                     p.RazorpayOrderId == request.RazorpayOrderId);

            if (payment == null)
                throw new KeyNotFoundException(
                    "Payment order not found.");

            // IDEMPOTENT RESPONSE FOR ALREADY SUCCESSFUL PAYMENT
            if (payment.PaymentStatus == "Successful")
            {
                if (payment.RazorpayPaymentId !=
                    request.RazorpayPaymentId)
                    throw new InvalidOperationException(
                        "Booking has already been paid.");

                return new VerifyPaymentResponseDto
                {
                    PaymentId = payment.PaymentId,
                    BookingId = payment.BookingId,
                    BookingReference = booking.BookingReference,
                    PaymentStatus = payment.PaymentStatus,
                    BookingStatus = booking.BookingStatus,
                    RazorpayPaymentId = payment.RazorpayPaymentId!
                };
            }

            if (payment.PaymentStatus != "Pending" ||
                booking.BookingStatus != "Pending")
                throw new InvalidOperationException(
                    "Payment or booking is not pending.");

            // STEP 1: VERIFY PAYMENT SIGNATURE
            bool validSignature =
                _razorpayService.VerifyPaymentSignature(
                    request.RazorpayOrderId,
                    request.RazorpayPaymentId,
                    request.RazorpaySignature);

            if (!validSignature)
                throw new InvalidOperationException(
                    "Invalid Razorpay signature.");

            // STEP 2: FETCH ACTUAL PAYMENT DETAILS FROM RAZORPAY
            using var razorpayPayment =
                await _razorpayService.FetchPaymentAsync(
                    request.RazorpayPaymentId);

            var root = razorpayPayment.RootElement;

            // STEP 3: READ PAYMENT DETAILS
            string razorpayPaymentId =
                root.GetProperty("id").GetString() ?? "";

            string razorpayOrderId =
                root.GetProperty("order_id").GetString() ?? "";

            string paymentMethod =
                root.GetProperty("method").GetString() ?? "";

            string razorpayStatus =
                root.GetProperty("status").GetString() ?? "";

            string razorpayCurrency =
                root.GetProperty("currency").GetString() ?? "";

            long razorpayAmount =
                root.GetProperty("amount").GetInt64();

            // STEP 4: VALIDATE PAYMENT ID
            if (razorpayPaymentId != request.RazorpayPaymentId)
                throw new InvalidOperationException(
                    "Razorpay payment ID mismatch.");

            // STEP 5: VALIDATE ORDER ID
            if (razorpayOrderId != payment.RazorpayOrderId)
                throw new InvalidOperationException(
                    "Razorpay order ID mismatch.");

            // STEP 6: VALIDATE PAYMENT AMOUNT
            long expectedAmountInPaise =
                checked(decimal.ToInt64(payment.Amount * 100m));

            if (razorpayAmount != expectedAmountInPaise)
                throw new InvalidOperationException(
                    "Razorpay payment amount mismatch.");

            // STEP 7: VALIDATE CURRENCY
            if (!string.Equals(
                razorpayCurrency,
                payment.Currency,
                StringComparison.OrdinalIgnoreCase))
            {
                throw new InvalidOperationException(
                    "Razorpay payment currency mismatch.");
            }

            // STEP 8: ENSURE PAYMENT IS CAPTURED
            if (razorpayStatus != "captured")
                throw new InvalidOperationException(
                    "Razorpay payment has not been captured.");

            if (string.IsNullOrWhiteSpace(paymentMethod))
                throw new InvalidOperationException(
                    "Razorpay payment method was not returned.");

            // STEP 9: SAVE VERIFIED PAYMENT DETAILS
            payment.RazorpayPaymentId = razorpayPaymentId;
            payment.PaymentMethod = paymentMethod;
            payment.PaymentStatus = "Successful";
            payment.PaymentDate = DateTime.UtcNow;

            await _context.SaveChangesAsync();

            // STEP 10: CONFIRM BOOKING
            // TEMPORARY LOCAL TESTING:
            // Replace with the actual Booking service confirmation method
            // during integration.
            string bookingStatus =
                await _bookingGateway.ConfirmBookingPaymentAsync(
                    request.BookingId, userId);

            // STEP 11: RETURN RESPONSE
            return new VerifyPaymentResponseDto
            {
                PaymentId = payment.PaymentId,
                BookingId = payment.BookingId,
                BookingReference = booking.BookingReference,
                PaymentStatus = payment.PaymentStatus,
                BookingStatus = bookingStatus,
                RazorpayPaymentId = payment.RazorpayPaymentId
            };
        }

        // HANDLE PAYMENT FAILURE
        public async Task<PaymentStatusDto> MarkPaymentFailedAsync(
            int userId,
            int bookingId)
        {
            // TEMPORARY LOCAL TESTING:
            // Replace with the actual Booking service call during integration.
            var booking =
                await _bookingGateway.GetBookingForPaymentAsync(
                    bookingId, userId);

            if (booking == null)
                throw new KeyNotFoundException("Booking not found.");

            var payment = await _context.Payments
                .Where(p => p.BookingId == bookingId)
                .OrderByDescending(p => p.PaymentId)
                .FirstOrDefaultAsync();

            if (payment == null)
                throw new KeyNotFoundException(
                    "Payment record not found.");

            if (payment.PaymentStatus == "Successful")
                throw new InvalidOperationException(
                    "Successful payment cannot be marked as failed.");

            if (payment.PaymentStatus == "Pending")
            {
                payment.PaymentStatus = "Failed";

                await _context.SaveChangesAsync();

                // TEMPORARY LOCAL TESTING:
                // Replace with the actual Booking service failure method
                // during integration.
                await _bookingGateway.FailBookingPaymentAsync(
                    bookingId, userId);
            }

            return new PaymentStatusDto
            {
                BookingId = payment.BookingId,
                PaymentStatus = payment.PaymentStatus,
                Amount = payment.Amount
            };
        }
    }
}
