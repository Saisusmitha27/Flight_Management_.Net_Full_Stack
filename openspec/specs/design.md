# Design: FlightTrust Platform

## Architecture Overview
- **Frontend**: Single Angular 22 standalone application (`FlightTrust.Web`) using pure HTML & CSS, Reactive Forms, `HttpClient`, `JwtInterceptor`, `AuthGuard`, and `AdminGuard`.
- **Backend**: Single ASP.NET Core Web API (`FlightTrust.API`) using Entity Framework Core Code First with Microsoft SQL Server.
- **Database**: 9 shared entities (`User`, `Airport`, `Flight`, `FlightSeat`, `SeatReservation`, `Booking`, `BookingPassenger`, `BookingSeat`, `Payment`) defined in `AppDbContext`.
- **Authoritative Contracts**: `openspec/docs/FLIGHTTRUST-INTEGRATION-CONTRACTS.md` is the single source of truth for all schemas, DTOs, and endpoints.

## Key Technical Decisions
1. **Concurrency on Seat Reservations**: `SeatsController` / `SeatService` uses SQL Server transactions (`IsolationLevel.Serializable` or `READ COMMITTED` with row-level update) to release expired reservations (`ExpiresAt < DateTime.UtcNow`) and lock requested `FlightSeat` rows before creating `SeatReservation` records.
2. **Backend-Calculated Pricing**: `BookingService` computes `BaseFare`, `SeatCharges`, `TaxesAndFees` (12%), and `TotalAmount` from database entities. Frontend-supplied amounts are never accepted.
3. **Razorpay Test Mode**: `PaymentService` creates Razorpay orders via Razorpay REST/SDK using `Razorpay:KeyId` and `Razorpay:KeySecret` from `appsettings.json`, and verifies `razorpay_signature` using HMAC-SHA256.
