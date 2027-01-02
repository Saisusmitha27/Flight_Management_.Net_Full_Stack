using Flight_backend.Data;
using Flight_backend.DTOs;
using Flight_backend.Services.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace Flight_backend.Services;

public class FlightSearchService : IFlightSearchService
{
    private readonly AppDbContext _context;

    public FlightSearchService(AppDbContext context)
    {
        _context = context;
    }

    public async Task<List<FlightRouteDto>> GetRoutesAsync()
    {
        return await _context.Flights
            .AsNoTracking()
            .Where(flight =>
                flight.Source != null &&
                flight.Destination != null &&
                flight.Source.Trim() != "" &&
                flight.Destination.Trim() != "")
            .Select(flight => new FlightRouteDto
            {
                Source = flight.Source.Trim(),
                Destination = flight.Destination.Trim()
            })
            .Distinct()
            .OrderBy(route => route.Source)
            .ThenBy(route => route.Destination)
            .ToListAsync();
    }

    public async Task<List<FlightSearchResponseDto>> SearchFlightsAsync(
        FlightSearchRequestDto request)
    {
        var source = request.Source.Trim();
        var destination = request.Destination.Trim();
        var departureDate = request.DepartureDate.Date;
        var nextDay = departureDate.AddDays(1);
        var now = DateTime.Now;

        return await _context.Flights
            .AsNoTracking()
            .Where(flight =>
                flight.Source.Trim() == source &&
                flight.Destination.Trim() == destination &&
                flight.DepartureTime >= departureDate &&
                flight.DepartureTime < nextDay &&
                flight.DepartureTime >= now &&
                flight.AvailableSeats >= request.Passengers)
            .OrderBy(flight => flight.DepartureTime)
            .Select(flight => new FlightSearchResponseDto
            {
                FlightId = flight.FlightId,
                FlightNumber = flight.FlightNumber,
                Source = flight.Source,
                Destination = flight.Destination,
                DepartureTime = flight.DepartureTime,
                ArrivalTime = flight.ArrivalTime,
                Price = flight.Price,
                AvailableSeats = flight.AvailableSeats
            })
            .ToListAsync();
    }
}
