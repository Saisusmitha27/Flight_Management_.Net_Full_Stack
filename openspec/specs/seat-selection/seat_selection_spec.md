# Module 3: Seat Selection and Seat Management (`seat-selection`)

> **Authoritative Contracts**: Refer to [FLIGHTTRUST-INTEGRATION-CONTRACTS.md](../FLIGHTTRUST-INTEGRATION-CONTRACTS.md) for exact entity, DTO, and API definitions.

## 1. Module Overview
Provides an interactive HTML/CSS aircraft seat map with rows, columns, aisle spacing, seat categories (`Economy`, `Business`, `First`), seat statuses (`Available`, `Selected`, `Reserved`, `Booked`), and 10-minute temporary seat reservations.

## 2. Functional Requirements
- Display selected flight summary and aircraft seat layout.
- Allow multi-seat selection/deselection and calculate seat charges.
- Reserve selected seats for 10 minutes (`ExpiresAt = ReservedAt + 10 min`) tied to `UserId`.
- Display live 10-minute reservation countdown timer.
- Release expired reservations automatically before checking availability.
- Use SQL Server transactions to prevent double-booking/race conditions.

## 3. Database Dependencies
- `FlightSeat`, `SeatReservation`, `Flight`.

## 4. DTOs & API Endpoints
- **DTOs**: `SeatDto`, `FlightSeatLayoutDto`, `SeatSelectionRequestDto`, `SeatReservationRequestDto`, `SeatReservationResponseDto`, `SelectedSeatDto`, `SeatReleaseRequestDto`, `SeatAvailabilityResponseDto`.
- **Endpoints** (`SeatsController` `/api/seats`):
  - `GET /api/seats/flight/{flightId}` (`[Authorize]`)
  - `POST /api/seats/reserve` (`[Authorize]`)
  - `POST /api/seats/release` (`[Authorize]`)
  - `GET /api/seats/availability/{flightId}` (`[Authorize]`)

### Sample Reserve Request & Response
```json
// POST /api/seats/reserve
{
  "flightId": 10,
  "flightSeatIds": [101, 102]
}
```
```json
{
  "success": true,
  "message": "Seats reserved for 10 minutes.",
  "data": {
    "reservationId": "3fa85f64-5717-4562-b3fc-2c963f66afa6",
    "flightId": 10,
    "expiresAt": "2026-12-27T12:10:00Z",
    "selectedSeats": [
      { "flightSeatId": 101, "seatNumber": "12A", "seatClass": "Economy", "seatPrice": 350.00 },
      { "flightSeatId": 102, "seatNumber": "12B", "seatClass": "Economy", "seatPrice": 250.00 }
    ],
    "totalSeatCharges": 600.00
  },
  "errors": null
}
```

## 5. Validation, Error Handling & Integration
- If any requested seat is already `Reserved` (unexpired) or `Booked`, return `409 Conflict`.
- **Integration**: Receives `flightId` from Module 2; sends `flightId`, `reservationId`, and `flightSeatIds` to Module 4 (`booking-management`).

## 6. Current Branch Implementation

The current Angular route is `/seat-selection/:flightId`. It preserves the passenger count from Flight Search, supports multi-passenger assignments, and hands the reservation details to `/booking/:flightId` for review. The implemented API routes are:

- `GET /api/flights/{flightId}/seats`
- `POST /api/seat-reservations`
- `PUT /api/seat-reservations/{reservationId}/assignments`
- `DELETE /api/seat-reservations/{reservationId}`

The implementation uses the `Seat` and `SeatReservation` entities, with a 10-minute reservation expiry. The `AddSeatSelectionTables` migration is limited to those two tables. The Booking page currently reviews the handoff; backend booking creation is outside this feature branch.
