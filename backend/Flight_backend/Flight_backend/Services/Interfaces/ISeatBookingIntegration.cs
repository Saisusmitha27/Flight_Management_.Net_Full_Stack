namespace Flight_backend.Services.Interfaces;

public interface ISeatBookingIntegration
{
    Task ConfirmReservationAsync(
        Guid reservationId,
        int bookingId,
        CancellationToken cancellationToken = default);
}
