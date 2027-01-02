using System;
using System.Collections.Generic;
using System.Data.Common;
using System.Threading.Tasks;
using Flight_backend.DTOs;
using Flight_backend.Services.Interfaces;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Logging;

namespace Flight_backend.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class FlightsController : ControllerBase
    {
        private readonly IFlightSearchService _flightSearchService;
        private readonly ILogger<FlightsController> _logger;

        public FlightsController(
            IFlightSearchService flightSearchService,
            ILogger<FlightsController> logger)
        {
            _flightSearchService = flightSearchService;
            _logger = logger;
        }

        [HttpGet("locations")]
        public async Task<ActionResult<List<FlightRouteDto>>> GetLocations()
        {
            try
            {
                return Ok(await _flightSearchService.GetRoutesAsync());
            }
            catch (DbException exception)
            {
                _logger.LogError(exception, "Flight route locations could not be loaded.");
                return Problem(
                    statusCode: StatusCodes.Status503ServiceUnavailable,
                    title: "Flight locations unavailable",
                    detail: "The flight locations could not be retrieved from the database.");
            }
        }

        [HttpGet("search")]
        public async Task<ActionResult<List<FlightSearchResponseDto>>> Search(
            [FromQuery] FlightSearchRequestDto request)
        {
            if (!ModelState.IsValid)
            {
                return BadRequest(ModelState);
            }

            if (string.IsNullOrWhiteSpace(request.Source)
                || string.IsNullOrWhiteSpace(request.Destination))
            {
                return BadRequest("Source and destination are required.");
            }

            request.Source = request.Source.Trim();
            request.Destination = request.Destination.Trim();

            if (string.Equals(request.Source, request.Destination, StringComparison.OrdinalIgnoreCase))
            {
                return BadRequest("Source and destination must be different.");
            }

            if (request.Passengers < 1)
            {
                return BadRequest("Passengers must be at least 1.");
            }

            if (request.DepartureDate.Date < DateTime.Today)
            {
                return BadRequest("Departure date cannot be in the past.");
            }

            try
            {
                var flights = await _flightSearchService.SearchFlightsAsync(request);
                return Ok(flights);
            }
            catch (DbException exception)
            {
                _logger.LogError(exception, "Flight search could not access the database.");
                return Problem(
                    statusCode: StatusCodes.Status503ServiceUnavailable,
                    title: "Flight search unavailable",
                    detail: "Flight records could not be retrieved from the database.");
            }
            catch (Exception exception)
            {
                _logger.LogError(exception, "An unexpected error occurred while searching for flights.");
                return Problem(
                    statusCode: StatusCodes.Status500InternalServerError,
                    title: "An unexpected error occurred while searching for flights.");
            }
        }
    }
}
