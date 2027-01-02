using System.Data;
using Flight_backend.Data;
using Flight_backend.DTOs;
using Flight_backend.Models;
using Flight_backend.Services.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace Flight_backend.Services;

public class SeatService(AppDbContext context) : ISeatService, ISeatBookingIntegration
{
    private static readonly string[] SeatColumns = ["A", "B", "C", "D", "E", "F"];
    private static readonly TimeSpan ReservationDuration = TimeSpan.FromMinutes(10);

    public async Task<IReadOnlyList<SeatDto>> GetSeatsAsync(
        int flightId,
        CancellationToken cancellationToken = default)
    {
        ValidateFlightId(flightId);
        await EnsureSeatLayoutAsync(flightId, cancellationToken);

        var now = DateTime.UtcNow;
        var seats = await context.Seats
            .Where(seat => seat.FlightId == flightId)
            .OrderBy(seat => seat.RowNumber)
            .ThenBy(seat => seat.ColumnNumber)
            .ToListAsync(cancellationToken);

        return seats.Select(seat => new SeatDto
        {
            Id = seat.Id,
            FlightId = seat.FlightId,
            SeatNumber = seat.SeatNumber,
            RowNumber = seat.RowNumber,
            ColumnNumber = seat.ColumnNumber,
            ColumnLabel = seat.ColumnLabel,
            Category = seat.Category.ToString(),
            Price = seat.Price,
            Status = (IsExpiredReservation(seat, now) ? SeatStatus.Available : seat.Status).ToString(),
            PassengerNumber = IsExpiredReservation(seat, now) ? null : seat.PassengerNumber
        }).ToList();
    }

    public async Task<SeatReservationDto> CreateReservationAsync(
        SeatReservationRequestDto request,
        CancellationToken cancellationToken = default)
    {
        ValidateFlightId(request.FlightId);
        ValidateAssignments(request.Assignments);
        await EnsureSeatLayoutAsync(request.FlightId, cancellationToken);

        await using var transaction = await context.Database.BeginTransactionAsync(cancellationToken);
        var now = DateTime.UtcNow;
        var reservation = new SeatReservation
        {
            Id = Guid.NewGuid(),
            FlightId = request.FlightId,
            CreatedAtUtc = now,
            ExpiresAtUtc = now.Add(ReservationDuration)
        };

        var seats = await GetRequestedSeatsAsync(
            request.FlightId,
            request.Assignments,
            cancellationToken);
        EnsureSeatsExist(request.Assignments, seats);
        EnsureSeatsAvailable(seats, reservation.Id, now);

        AssignSeats(seats, request.Assignments, reservation);
        context.SeatReservations.Add(reservation);

        try
        {
            await context.SaveChangesAsync(cancellationToken);
            await transaction.CommitAsync(cancellationToken);
        }
        catch (DbUpdateConcurrencyException)
        {
            throw new SeatSelectionConflictException(
                "One or more selected seats were reserved by another passenger. Refresh and choose again.");
        }

        return CreateReservationDto(reservation, seats);
    }

    public async Task<SeatReservationDto> UpdateReservationAsync(
        Guid reservationId,
        UpdateSeatSelectionRequestDto request,
        CancellationToken cancellationToken = default)
    {
        ValidateAssignments(request.Assignments, allowEmpty: true);

        await using var transaction = await context.Database.BeginTransactionAsync(cancellationToken);
        var reservation = await context.SeatReservations
            .SingleOrDefaultAsync(item => item.Id == reservationId, cancellationToken)
            ?? throw new SeatSelectionNotFoundException("Seat reservation was not found.");
        var now = DateTime.UtcNow;
        EnsureReservationActive(reservation, now);

        var currentSeats = await context.Seats
            .Where(seat => seat.ReservationId == reservationId)
            .ToListAsync(cancellationToken);
        var requestedSeats = await GetRequestedSeatsAsync(
            reservation.FlightId,
            request.Assignments,
            cancellationToken);
        EnsureSeatsExist(request.Assignments, requestedSeats);
        EnsureSeatsAvailable(requestedSeats, reservationId, now);

        var requestedById = request.Assignments.ToDictionary(item => item.SeatId);
        foreach (var seat in currentSeats.Where(item => !requestedById.ContainsKey(item.Id)))
        {
            ReleaseSeat(seat);
        }

        reservation.ExpiresAtUtc = now.Add(ReservationDuration);
        AssignSeats(requestedSeats, request.Assignments, reservation);

        try
        {
            await context.SaveChangesAsync(cancellationToken);
            await transaction.CommitAsync(cancellationToken);
        }
        catch (DbUpdateConcurrencyException)
        {
            throw new SeatSelectionConflictException(
                "The seat selection changed while you were updating it. Refresh and try again.");
        }

        return CreateReservationDto(reservation, requestedSeats);
    }

    public async Task ReleaseReservationAsync(
        Guid reservationId,
        CancellationToken cancellationToken = default)
    {
        await using var transaction = await context.Database.BeginTransactionAsync(cancellationToken);
        var reservation = await context.SeatReservations
            .SingleOrDefaultAsync(item => item.Id == reservationId, cancellationToken)
            ?? throw new SeatSelectionNotFoundException("Seat reservation was not found.");

        if (reservation.Status == SeatReservationStatus.Confirmed)
        {
            throw new SeatSelectionConflictException("A confirmed reservation cannot be released.");
        }

        var seats = await context.Seats
            .Where(seat => seat.ReservationId == reservationId)
            .ToListAsync(cancellationToken);
        foreach (var seat in seats)
        {
            ReleaseSeat(seat);
        }

        context.SeatReservations.Remove(reservation);
        try
        {
            await context.SaveChangesAsync(cancellationToken);
            await transaction.CommitAsync(cancellationToken);
        }
        catch (DbUpdateConcurrencyException)
        {
            throw new SeatSelectionConflictException(
                "The reservation changed while it was being released. Refresh and try again.");
        }
    }

    public async Task ConfirmReservationAsync(
        Guid reservationId,
        int bookingId,
        CancellationToken cancellationToken = default)
    {
        if (bookingId <= 0)
        {
            throw new ArgumentOutOfRangeException(nameof(bookingId));
        }

        await using var transaction = await context.Database.BeginTransactionAsync(cancellationToken);
        var reservation = await context.SeatReservations
            .SingleOrDefaultAsync(item => item.Id == reservationId, cancellationToken)
            ?? throw new SeatSelectionNotFoundException("Seat reservation was not found.");
        EnsureReservationActive(reservation, DateTime.UtcNow);

        var seats = await context.Seats
            .Where(seat => seat.ReservationId == reservationId)
            .ToListAsync(cancellationToken);
        if (seats.Count == 0)
        {
            throw new SeatSelectionConflictException("The reservation has no assigned seats.");
        }

        foreach (var seat in seats)
        {
            seat.Status = SeatStatus.Booked;
            seat.ReservationId = null;
            seat.PassengerNumber = null;
            seat.ReservedUntilUtc = null;
        }

        reservation.Status = SeatReservationStatus.Confirmed;
        reservation.BookingId = bookingId;

        try
        {
            await context.SaveChangesAsync(cancellationToken);
            await transaction.CommitAsync(cancellationToken);
        }
        catch (DbUpdateConcurrencyException)
        {
            throw new SeatSelectionConflictException(
                "The reservation changed before it could be confirmed.");
        }
    }

    private async Task EnsureSeatLayoutAsync(int flightId, CancellationToken cancellationToken)
    {
        if (!await context.Flights.AnyAsync(flight => flight.FlightId == flightId, cancellationToken))
        {
            throw new SeatSelectionNotFoundException("Flight was not found.");
        }

        if (await context.Seats.AnyAsync(seat => seat.FlightId == flightId, cancellationToken))
        {
            return;
        }

        await using var transaction = await context.Database.BeginTransactionAsync(
            IsolationLevel.Serializable,
            cancellationToken);

        if (!await context.Seats.AnyAsync(seat => seat.FlightId == flightId, cancellationToken))
        {
            context.Seats.AddRange(CreateDefaultLayout(flightId));
            await context.SaveChangesAsync(cancellationToken);
        }

        await transaction.CommitAsync(cancellationToken);
    }

    private static IEnumerable<Seat> CreateDefaultLayout(int flightId)
    {
        for (var row = 1; row <= 24; row++)
        {
            var category = row <= 2
                ? SeatCategory.Business
                : row <= 5
                    ? SeatCategory.PremiumEconomy
                    : SeatCategory.Economy;
            var price = category switch
            {
                SeatCategory.Business => 3500m,
                SeatCategory.PremiumEconomy => 1500m,
                _ => 0m
            };

            for (var column = 0; column < SeatColumns.Length; column++)
            {
                var label = SeatColumns[column];
                yield return new Seat
                {
                    FlightId = flightId,
                    SeatNumber = $"{row}{label}",
                    RowNumber = row,
                    ColumnNumber = column + 1,
                    ColumnLabel = label,
                    Category = category,
                    Price = price
                };
            }
        }
    }

    private async Task<List<Seat>> GetRequestedSeatsAsync(
        int flightId,
        IReadOnlyCollection<SeatAssignmentRequestDto> assignments,
        CancellationToken cancellationToken)
    {
        var seatIds = assignments.Select(assignment => assignment.SeatId).ToArray();
        return await context.Seats
            .Where(seat => seat.FlightId == flightId && seatIds.Contains(seat.Id))
            .ToListAsync(cancellationToken);
    }

    private static void EnsureSeatsExist(
        IReadOnlyCollection<SeatAssignmentRequestDto> assignments,
        IReadOnlyCollection<Seat> seats)
    {
        if (seats.Count != assignments.Count)
        {
            throw new SeatSelectionNotFoundException(
                "One or more selected seats do not belong to this flight.");
        }
    }

    private static void EnsureSeatsAvailable(
        IEnumerable<Seat> seats,
        Guid reservationId,
        DateTime now)
    {
        if (seats.Any(seat =>
                seat.Status == SeatStatus.Booked ||
                (seat.Status == SeatStatus.Reserved &&
                 seat.ReservationId != reservationId &&
                 !IsExpiredReservation(seat, now))))
        {
            throw new SeatSelectionConflictException(
                "One or more selected seats are no longer available.");
        }
    }

    private static void AssignSeats(
        IEnumerable<Seat> seats,
        IEnumerable<SeatAssignmentRequestDto> assignments,
        SeatReservation reservation)
    {
        var passengerBySeatId = assignments.ToDictionary(
            assignment => assignment.SeatId,
            assignment => assignment.PassengerNumber);

        foreach (var seat in seats)
        {
            seat.Status = SeatStatus.Reserved;
            seat.ReservationId = reservation.Id;
            seat.PassengerNumber = passengerBySeatId[seat.Id];
            seat.ReservedUntilUtc = reservation.ExpiresAtUtc;
        }
    }

    private static void ReleaseSeat(Seat seat)
    {
        seat.Status = SeatStatus.Available;
        seat.ReservationId = null;
        seat.PassengerNumber = null;
        seat.ReservedUntilUtc = null;
    }

    private static SeatReservationDto CreateReservationDto(
        SeatReservation reservation,
        IEnumerable<Seat> seats)
    {
        var assignments = seats
            .OrderBy(seat => seat.PassengerNumber)
            .Select(seat => new SeatReservationAssignmentDto
            {
                SeatId = seat.Id,
                SeatNumber = seat.SeatNumber,
                PassengerNumber = seat.PassengerNumber!.Value,
                Category = seat.Category.ToString(),
                Price = seat.Price
            })
            .ToList();

        return new SeatReservationDto
        {
            ReservationId = reservation.Id,
            FlightId = reservation.FlightId,
            ExpiresAtUtc = reservation.ExpiresAtUtc,
            TotalPrice = assignments.Sum(assignment => assignment.Price),
            Assignments = assignments
        };
    }

    private static bool IsExpiredReservation(Seat seat, DateTime now) =>
        seat.Status == SeatStatus.Reserved &&
        seat.ReservedUntilUtc.HasValue &&
        seat.ReservedUntilUtc.Value <= now;

    private static void EnsureReservationActive(SeatReservation reservation, DateTime now)
    {
        if (reservation.Status != SeatReservationStatus.Active)
        {
            throw new SeatSelectionConflictException("This seat reservation is no longer active.");
        }

        if (reservation.ExpiresAtUtc <= now)
        {
            throw new SeatReservationExpiredException(
                "The seat reservation expired. Select available seats again.");
        }
    }

    private static void ValidateFlightId(int flightId)
    {
        if (flightId <= 0)
        {
            throw new ArgumentOutOfRangeException(nameof(flightId));
        }
    }

    private static void ValidateAssignments(
        IReadOnlyCollection<SeatAssignmentRequestDto> assignments,
        bool allowEmpty = false)
    {
        if ((!allowEmpty && assignments.Count == 0) || assignments.Count > 9)
        {
            throw new ArgumentException("Select between one and nine seats.");
        }

        if (assignments.Any(assignment =>
                assignment.SeatId <= 0 ||
                assignment.PassengerNumber is < 1 or > 9))
        {
            throw new ArgumentException("Seat IDs and passenger numbers must be valid.");
        }

        if (assignments.Select(assignment => assignment.SeatId).Distinct().Count()
                != assignments.Count ||
            assignments.Select(assignment => assignment.PassengerNumber).Distinct().Count()
                != assignments.Count)
        {
            throw new ArgumentException(
                "Each seat and passenger can appear only once in a selection.");
        }
    }
}
