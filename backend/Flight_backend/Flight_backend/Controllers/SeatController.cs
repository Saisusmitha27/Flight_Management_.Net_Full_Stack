using System.Data.Common;
using Flight_backend.DTOs;
using Flight_backend.Services;
using Flight_backend.Services.Interfaces;
using Microsoft.AspNetCore.Mvc;

namespace Flight_backend.Controllers;

[ApiController]
[Route("api")]
public class SeatController(
    ISeatService seatService,
    ILogger<SeatController> logger) : ControllerBase
{
    [HttpGet("flights/{flightId:int}/seats")]
    [ProducesResponseType<IReadOnlyList<SeatDto>>(StatusCodes.Status200OK)]
    public async Task<ActionResult<IReadOnlyList<SeatDto>>> GetSeats(
        int flightId,
        CancellationToken cancellationToken)
    {
        if (flightId <= 0)
        {
            return BadRequest(new ProblemDetails
            {
                Title = "Invalid flight",
                Detail = "Flight ID must be greater than zero."
            });
        }

        try
        {
            return Ok(await seatService.GetSeatsAsync(flightId, cancellationToken));
        }
        catch (SeatSelectionNotFoundException exception)
        {
            return NotFound(ToProblem(exception.Message));
        }
        catch (DbException exception)
        {
            logger.LogError(exception, "Seat layout lookup failed for flight {FlightId}.", flightId);
            return StatusCode(StatusCodes.Status503ServiceUnavailable, DatabaseUnavailable());
        }
    }

    [HttpPost("seat-reservations")]
    [ProducesResponseType<SeatReservationDto>(StatusCodes.Status201Created)]
    public async Task<ActionResult<SeatReservationDto>> CreateReservation(
        SeatReservationRequestDto request,
        CancellationToken cancellationToken)
    {
        try
        {
            var reservation = await seatService.CreateReservationAsync(request, cancellationToken);
            return CreatedAtAction(
                nameof(GetSeats),
                new { flightId = reservation.FlightId },
                reservation);
        }
        catch (SeatSelectionConflictException exception)
        {
            return Conflict(ToProblem(exception.Message));
        }
        catch (SeatSelectionNotFoundException exception)
        {
            return NotFound(ToProblem(exception.Message));
        }
        catch (ArgumentException exception)
        {
            return BadRequest(ToProblem(exception.Message));
        }
        catch (DbException exception)
        {
            logger.LogError(
                exception,
                "Seat reservation creation failed for flight {FlightId}.",
                request.FlightId);
            return StatusCode(StatusCodes.Status503ServiceUnavailable, DatabaseUnavailable());
        }
    }

    [HttpPut("seat-reservations/{reservationId:guid}/assignments")]
    [ProducesResponseType<SeatReservationDto>(StatusCodes.Status200OK)]
    public async Task<ActionResult<SeatReservationDto>> UpdateSelection(
        Guid reservationId,
        UpdateSeatSelectionRequestDto request,
        CancellationToken cancellationToken)
    {
        try
        {
            return Ok(await seatService.UpdateReservationAsync(
                reservationId,
                request,
                cancellationToken));
        }
        catch (SeatSelectionConflictException exception)
        {
            return Conflict(ToProblem(exception.Message));
        }
        catch (SeatSelectionNotFoundException exception)
        {
            return NotFound(ToProblem(exception.Message));
        }
        catch (SeatReservationExpiredException exception)
        {
            return StatusCode(StatusCodes.Status410Gone, ToProblem(exception.Message));
        }
        catch (ArgumentException exception)
        {
            return BadRequest(ToProblem(exception.Message));
        }
        catch (DbException exception)
        {
            logger.LogError(
                exception,
                "Seat assignment update failed for reservation {ReservationId}.",
                reservationId);
            return StatusCode(StatusCodes.Status503ServiceUnavailable, DatabaseUnavailable());
        }
    }

    [HttpDelete("seat-reservations/{reservationId:guid}")]
    public async Task<IActionResult> ReleaseReservation(
        Guid reservationId,
        CancellationToken cancellationToken)
    {
        try
        {
            await seatService.ReleaseReservationAsync(reservationId, cancellationToken);
            return NoContent();
        }
        catch (SeatSelectionConflictException exception)
        {
            return Conflict(ToProblem(exception.Message));
        }
        catch (SeatSelectionNotFoundException exception)
        {
            return NotFound(ToProblem(exception.Message));
        }
        catch (DbException exception)
        {
            logger.LogError(
                exception,
                "Seat reservation release failed for reservation {ReservationId}.",
                reservationId);
            return StatusCode(StatusCodes.Status503ServiceUnavailable, DatabaseUnavailable());
        }
    }

    private static ProblemDetails ToProblem(string detail) =>
        new() { Title = "Seat selection failed", Detail = detail };

    private static ProblemDetails DatabaseUnavailable() =>
        new()
        {
            Status = StatusCodes.Status503ServiceUnavailable,
            Title = "Seat inventory is unavailable",
            Detail = "The seat database cannot be reached or its schema is not current. Check the development connection string and apply pending migrations."
        };
}
