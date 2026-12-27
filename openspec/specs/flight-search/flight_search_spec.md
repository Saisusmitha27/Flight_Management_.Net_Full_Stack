# Module 2: Flight Search, Flight Listing and Customer Homepage (`flight-search`)

> **Authoritative Contracts**: Refer to [FLIGHTTRUST-INTEGRATION-CONTRACTS.md](../../../docs/FLIGHTTRUST-INTEGRATION-CONTRACTS.md) for exact entity, DTO, and API definitions.

## 1. Module Overview
Provides the Customer Homepage (landing page with automatic upcoming flight listing), flight search with airport swap, flight details view, and Admin flight/airport management.

## 2. Functional Requirements
- **Customer Homepage**: Pure HTML/CSS landing page with FlightTrust navbar (`Home`, `Search Flights`, `My Bookings`, `Refunds`, `Profile`, `Logout`), Hero section, Flight Search form, automatically loaded upcoming flights from SQL Server, popular routes, transparent pricing, secure booking info, and footer.
- **Flight Search**: `TripType`, `DepartureAirportId`, `ArrivalAirportId`, `DepartureDate`, `ReturnDate`, `Passengers`, `TravelClass`. Support airport swap; prevent identical departure and arrival airports.
- **Automatic Listing vs. Search**: `GET /api/flights/upcoming` returns all bookable `Scheduled` future flights with `AvailableSeats > 0`; `POST /api/flights/search` filters by route, date, and passenger count.
- **Admin Management**: Add, update, delete flights and manage flight status/availability.

## 3. Database Dependencies
- `Flight`, `Airport`, `FlightSeat` (auto-generated when a flight is created).

## 4. DTOs & API Endpoints
- **DTOs**: `AirportDto`, `FlightSearchRequestDto`, `FlightResponseDto`, `FlightListResponseDto`, `FlightDetailsDto`, `CreateFlightRequestDto`, `UpdateFlightRequestDto`, `FlightAvailabilityDto`.
- **Endpoints**:
  - `GET /api/airports` (Public)
  - `GET /api/flights/upcoming` (`[Authorize]`)
  - `POST /api/flights/search` (`[Authorize]`)
  - `GET /api/flights/{flightId}` (`[Authorize]`)
  - `POST /api/flights` (`[Authorize(Roles="Admin")]`)
  - `PUT /api/flights/{flightId}` (`[Authorize(Roles="Admin")]`)
  - `DELETE /api/flights/{flightId}` (`[Authorize(Roles="Admin")]`)

### Sample Search Request
```json
// POST /api/flights/search
{
  "tripType": "OneWay",
  "departureAirportId": 1,
  "arrivalAirportId": 2,
  "departureDate": "2026-12-30T00:00:00Z",
  "returnDate": null,
  "passengers": 2,
  "travelClass": "Economy"
}
```

## 5. Validation, Error Handling & Integration
- `DepartureAirportId == ArrivalAirportId` returns `400 Bad Request`.
- Missing flight returns `404 Not Found`.
- **Integration**: Passes `flightId` to Module 3 (`seat-selection`) via `/seats/:flightId`.
