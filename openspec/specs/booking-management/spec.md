# Module 4: Booking Management (`booking-management`)

> **Authoritative Contracts**: Refer to [FLIGHTTRUST-INTEGRATION-CONTRACTS.md](../../../docs/FLIGHTTRUST-INTEGRATION-CONTRACTS.md) for exact entity, DTO, and API definitions.

## 1. Module Overview
Manages passenger details entry, backend fare calculation, `Pending` booking creation, booking cancellation, and the post-payment Booking Confirmation page.

## 2. Functional Requirements
- Receive `flightId`, `reservationId`, `flightSeatIds`, and `passengers` (one per seat).
- Validate reservation ownership (`UserId`) and non-expiration.
- Calculate `BaseFare`, `SeatCharges`, `TaxesAndFees` (12%), and `TotalAmount` strictly on the backend.
- Generate unique `BookingReference` (e.g., `FT-2026-849201`) and create `Booking` (`Pending`), `BookingPassenger`, and `BookingSeat` records.
- Update `BookingStatus` to `Confirmed` or `Failed` based on Module 5 payment verification.
- Display Booking Confirmation page after payment verification.

## 3. Database Dependencies
- `Booking`, `BookingPassenger`, `BookingSeat`, `SeatReservation`, `FlightSeat`, `Flight`, `Payment`.

## 4. DTOs & API Endpoints
- **DTOs**: `CreateBookingRequestDto`, `BookingResponseDto`, `BookingDetailsDto`, `BookingPassengerDto`, `BookingSeatDto`, `BookingSummaryDto`, `BookingHistoryDto`, `CancelBookingRequestDto`, `BookingConfirmationDto`.
- **Endpoints** (`BookingsController` `/api/bookings`):
  - `POST /api/bookings` (`[Authorize]`) -> `201 Created`
  - `GET /api/bookings/{bookingId}/summary` (`[Authorize]`) -> `200 OK`
  - `GET /api/bookings/{bookingId}/confirmation` (`[Authorize]`) -> `200 OK`
  - `GET /api/bookings/{bookingId}` (`[Authorize]`) -> `200 OK`
  - `POST /api/bookings/{bookingId}/cancel` (`[Authorize]`) -> `200 OK`

## 5. Validation, Error Handling & Integration
- Expired reservation returns `409 Conflict`.
- Passenger count mismatch with seat count returns `400 Bad Request`.
- **Integration**: Receives reservation data from Module 3; passes `bookingId` to Module 5 (`payment-integration`).
