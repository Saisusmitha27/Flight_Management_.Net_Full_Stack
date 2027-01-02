# FlightTrust – Overall Project Specification

## 1. Project Overview

**FlightTrust** is a full-stack online flight booking and management web application. Customers can register, log in, explore available upcoming flights, search for specific flights, view flight details, interactively select seats on an aircraft layout, enter passenger details, pay via Razorpay Test Mode, and manage their booking history and refunds. Administrators access a dedicated deep-navy-and-white Admin Dashboard to manage flights, airports, schedules, seat availability, bookings, users, and payment transactions.

The application is designed for a **3-developer collaborative team** working on **one shared repository** (one Angular 22 frontend project and one ASP.NET Core Web API backend project) divided into **seven functional modules**.

## 2. Mandatory Technology Stack

### Frontend

- **Framework**: Angular 22 (standalone components, TypeScript, Angular Router, Reactive Forms, `HttpClient`, HTTP Interceptors, Route Guards).
- **Styling**: Pure HTML and CSS only. **No** Bootstrap, Tailwind CSS, Angular Material, or external UI/CSS component libraries.

### Backend

- **Framework**: ASP.NET Core Web API (C#, Visual Studio compatible).
- **ORM & Database**: Entity Framework Core Code First with Microsoft SQL Server (local).
- **Security**: JWT Bearer Authentication, Role-based Authorization (`Customer`, `Admin`), password hashing.
- **Architecture**: Simple layered structure (`Controllers` -> `Services` / `Interfaces` -> `Data` / `Models` -> `DTOs`). No unnecessary repository abstractions.

### Payment

- **Provider**: Razorpay Test Mode APIs.
- Backend creates Razorpay orders and verifies HMAC-SHA256 signatures.
- Angular opens Razorpay Checkout.
- Razorpay Key Secret never leaves the backend; frontend-supplied amounts are never trusted.

## 3. Project Structure

### Angular (`frontend/frontend_flight/src/app/`)

```text
frontend/frontend_flight/src/app/
  core/
    guards/          # Existing authentication guards
    services/        # Existing AuthService and ApiConfigService
  features/
    auth/            # Teammate-owned Login and Register
    payment/         # Teammate-owned Payment implementation
    home/            # FlightTrust landing page
    flight-search/   # Flight route and date search
    seat-selection/  # Seat map, reservations, passenger assignments
    booking/         # Seat reservation review/handoff only
```

### ASP.NET Core (`backend/Flight_backend/`)

```text
backend/Flight_backend/
  Flight_backend.slnx
  Flight_backend/
    Controllers/      # Auth, Payment, Flight Search, Seat Selection
    Data/             # AppDbContext.cs
    Models/           # Existing Auth/Payment entities + Flight/Seat entities
    DTOs/
    Services/
      Interfaces/
    Migrations/       # Seat and SeatReservation tables only in this feature
    Program.cs
```

## 4. Shared Conventions & Consistency Rules

1. **Single Source of Truth**: [`openspec/specs/FLIGHTTRUST-INTEGRATION-CONTRACTS.md`](./FLIGHTTRUST-INTEGRATION-CONTRACTS.md) records the project-wide contracts and the branch's implemented endpoints.
2. **Consistent ID Types**: `UserId`, `AirportId`, `FlightId`, `FlightSeatId`, `ReservationId`, `BookingId`, `BookingPassengerId`, `BookingSeatId`, and `PaymentId` are all `int` (SQL `INT IDENTITY(1,1)`), except `ReservationId` which is `Guid` (`UNIQUEIDENTIFIER`) to support unguessable reservation tokens.
3. **JSON Naming**: `camelCase` in JSON (ASP.NET Core default `System.Text.Json`), `PascalCase` in C# DTOs, `camelCase` in TypeScript interfaces.
4. **Dates & Money**: ISO 8601 UTC strings (`yyyy-MM-ddTHH:mm:ssZ`) for all date-times; `decimal(18,2)` on backend and `number` in TypeScript for monetary amounts.
5. **Standard API Wrapper**: Use `ApiResponse<T>` for project modules that implement the shared wrapper. The current Flight Search and Seat Selection endpoints return direct DTO payloads or `ProblemDetails`, as documented in the implementation contract.

## 5. Current Feature Branch Scope

The `feature/flighttrust-pr-ready` branch is based on the target repository's `main`. Its feature changes add Flight Search and Seat Selection under the paths above, plus a booking-review handoff; they do not add a separate Authentication or Payment implementation. The existing teammate-owned Authentication and Payment modules remain unchanged. The actual implemented endpoint and database migration scope is documented in the integration contract's implementation section.
