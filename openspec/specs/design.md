# Design: FlightTrust Platform

## Architecture Overview
- **Frontend**: Angular 22 standalone application at `frontend/frontend_flight`, using the existing Auth/Payment features and the Flight Search and Seat Selection features under `src/app/features/`.
- **Backend**: ASP.NET Core Web API at `backend/Flight_backend/Flight_backend`, using Entity Framework Core and Microsoft SQL Server.
- **Database**: 9 shared entities (`User`, `Airport`, `Flight`, `FlightSeat`, `SeatReservation`, `Booking`, `BookingPassenger`, `BookingSeat`, `Payment`) defined in `AppDbContext`.
- **Authoritative Contracts**: [`openspec/specs/FLIGHTTRUST-INTEGRATION-CONTRACTS.md`](./FLIGHTTRUST-INTEGRATION-CONTRACTS.md) records the project-wide schemas, DTOs, endpoints, and actual Flight Search/Seat Selection implementation.

The current feature branch adds Flight Search and Seat Selection only. Authentication and Payment are preserved from the target repository's `main`; the booking page added here reviews the seat-reservation handoff and does not claim to create a booking or complete a payment.

## Key Technical Decisions
1. **Concurrency on Seat Reservations**: `SeatsController` / `SeatService` uses SQL Server transactions (`IsolationLevel.Serializable` or `READ COMMITTED` with row-level update) to release expired reservations (`ExpiresAt < DateTime.UtcNow`) and lock requested `FlightSeat` rows before creating `SeatReservation` records.
2. **Backend-Calculated Pricing (planned)**: When the shared Booking API is integrated, it must compute `BaseFare`, `SeatCharges`, `TaxesAndFees` (12%), and `TotalAmount` from database entities. Frontend-supplied amounts must not be accepted.
3. **Razorpay Test Mode**: `PaymentService` creates Razorpay orders via Razorpay REST/SDK using `Razorpay:KeyId` and `Razorpay:KeySecret` from `appsettings.json`, and verifies `razorpay_signature` using HMAC-SHA256.
