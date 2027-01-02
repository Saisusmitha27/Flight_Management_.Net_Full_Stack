using System.Collections.Generic;
using System.Threading.Tasks;
using Flight_backend.DTOs;

namespace Flight_backend.Services.Interfaces
{
    public interface IFlightSearchService
    {
        Task<List<FlightSearchResponseDto>> SearchFlightsAsync(FlightSearchRequestDto request);

        Task<List<FlightRouteDto>> GetRoutesAsync();
    }
}
