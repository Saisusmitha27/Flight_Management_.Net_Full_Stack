using Flight_backend.DTOs;

namespace Flight_backend.Services.Interfaces;

public interface ISeatService
{
    Task<IReadOnlyList<SeatDto>> GetSeatsAsync(
        int flightId,
        CancellationToken cancellationToken = default);

    Task<SeatReservationDto> CreateReservationAsync(
        SeatReservationRequestDto request,
        CancellationToken cancellationToken = default);

    Task<SeatReservationDto> UpdateReservationAsync(
        Guid reservationId,
        UpdateSeatSelectionRequestDto request,
        CancellationToken cancellationToken = default);

    Task ReleaseReservationAsync(
        Guid reservationId,
        CancellationToken cancellationToken = default);
}
