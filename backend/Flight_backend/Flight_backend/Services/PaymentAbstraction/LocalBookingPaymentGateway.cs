namespace Flight_backend.Services.PaymentAbstraction
{
    public class LocalBookingPaymentGateway : IBookingPaymentGateway
    {
        private readonly Dictionary<int, BookingPaymentInfo> _bookings;

        public LocalBookingPaymentGateway()
        {
            // Temporary sample booking for local payment testing.
            _bookings = new Dictionary<int, BookingPaymentInfo>
            {
                {
                    1,
                    new BookingPaymentInfo
                    {
                        BookingId = 1,
                        BookingReference = "FT100001",
                        UserId = 2,
                        TotalAmount = 5500.00m,
                        BookingStatus = "Pending"
                    }
                },
                {
            2,
            new BookingPaymentInfo
            {
                BookingId = 2,
                BookingReference = "FT100002",
                UserId = 2,
                TotalAmount = 7200.00m,
                BookingStatus = "Pending"
            }
            },
            {
            3,
            new BookingPaymentInfo
            {
                BookingId = 3,
                BookingReference = "FT100003",
                UserId = 2,
                TotalAmount = 55000.00m,
                BookingStatus = "Pending"
            }
        },
            {
            4,
            new BookingPaymentInfo
            {
                BookingId = 4,
                BookingReference = "FT100004",
                UserId = 2,
                TotalAmount = 43000.00m,
                BookingStatus = "Pending"
            }
        }
            };
        }

        public Task<BookingPaymentInfo?> GetBookingForPaymentAsync(
            int bookingId,
            int userId)
        {
            if (!_bookings.TryGetValue(bookingId, out var booking))
                return Task.FromResult<BookingPaymentInfo?>(null);

            if (booking.UserId != userId)
                return Task.FromResult<BookingPaymentInfo?>(null);

            return Task.FromResult<BookingPaymentInfo?>(booking);
        }

        public Task<string> ConfirmBookingPaymentAsync(
            int bookingId,
            int userId)
        {
            if (!_bookings.TryGetValue(bookingId, out var booking) ||
                booking.UserId != userId)
            {
                throw new KeyNotFoundException("Booking not found.");
            }

            if (booking.BookingStatus != "Pending")
                throw new InvalidOperationException(
                    "Booking cannot be confirmed.");

            booking.BookingStatus = "Confirmed";

            return Task.FromResult(booking.BookingStatus);
        }

        public Task<string> FailBookingPaymentAsync(
            int bookingId,
            int userId)
        {
            if (!_bookings.TryGetValue(bookingId, out var booking) ||
                booking.UserId != userId)
            {
                throw new KeyNotFoundException("Booking not found.");
            }

            if (booking.BookingStatus != "Pending")
                throw new InvalidOperationException(
                    "Booking cannot be marked as failed.");

            booking.BookingStatus = "Failed";

            return Task.FromResult(booking.BookingStatus);
        }
    }
}
