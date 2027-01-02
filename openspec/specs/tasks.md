# Tasks: FlightTrust Platform

## 1. Shared Foundation & Database
- [ ] 1.1 Initialize the ASP.NET Core Web API (`backend/Flight_backend/Flight_backend`) and Angular 22 app (`frontend/frontend_flight`) in the shared repository.
- [ ] 1.2 Create the 9 shared EF Core entities (`User`, `Airport`, `Flight`, `FlightSeat`, `SeatReservation`, `Booking`, `BookingPassenger`, `BookingSeat`, `Payment`) and `AppDbContext` matching `openspec/specs/FLIGHTTRUST-INTEGRATION-CONTRACTS.md`.
- [ ] 1.3 Run initial EF Core migration and seed initial `Airport` and `Admin` user records.
- [ ] 1.4 Implement `ApiResponse<T>` wrapper and `GlobalExceptionMiddleware`.

## 2. Module 1: User Authentication & Authorization
- [ ] 2.1 Implement `AuthService` and `AuthController` (`/api/auth/register`, `/api/auth/login`, `/api/auth/me`) with JWT Bearer auth.
- [ ] 2.2 Implement Angular `AuthService`, `JwtInterceptor`, `AuthGuard`, `AdminGuard`, Login, and Register components.

## 3. Module 2: Flight Search, Listing & Customer Homepage
- [ ] 3.1 Implement `FlightService`, `FlightsController`, and `AirportsController` (`/api/airports`, `/api/flights/upcoming`, `/api/flights/search`, `/api/flights/{id}`, Admin CRUD).
- [ ] 3.2 Implement Angular Customer Homepage (pure HTML/CSS), Flight Search form with airport swap, Flight Listing, and Flight Details.

## 4. Module 3: Seat Selection & Management
- [ ] 4.1 Implement `SeatService` and `SeatsController` with 10-minute `SeatReservation` expiry and SQL Server transaction concurrency.
- [ ] 4.2 Implement Angular interactive aircraft seat map (rows, columns, aisle, statuses, 10-minute countdown).

## 5. Module 4: Booking Management
- [ ] 5.1 Implement `BookingService` and `BookingsController` (backend fare calculation, `Pending` booking creation, cancellation, confirmation).
- [ ] 5.2 Implement Angular Passenger Details form, Booking Summary, and Booking Confirmation page.

## 6. Module 5: Payment Integration (Razorpay Test Mode)
- [ ] 6.1 Implement `PaymentService` and `PaymentsController` (`/api/payments/create-order`, `/api/payments/verify`, `/api/payments/fail/{bookingId}`) with HMAC-SHA256 verification.
- [ ] 6.2 Implement Angular Payment page with Booking Summary and Razorpay Checkout integration.

## 7. Module 6 & 7: User Dashboard & Admin Dashboard
- [ ] 7.1 Implement `UserDashboardController` and Angular User Dashboard (Bookings, Refunds, Profile).
- [ ] 7.2 Implement `AdminController` and deep-navy-and-white Angular Admin Dashboard (Statistics, Flight Activity, Recent Bookings, Management).

## 8. Current PR Branch: Flight Search and Seat Selection
- [x] 8.1 Integrate Flight Search and Seat Selection into `backend/Flight_backend/Flight_backend` and `frontend/frontend_flight`.
- [x] 8.2 Preserve the target `main` Authentication and teammate-owned Payment modules.
- [x] 8.3 Add a migration limited to the `Seats` and `SeatReservations` tables; do not create or drop the existing `Users` or `Payments` tables.
- [x] 8.4 Build the backend and frontend and run the Angular unit tests.
