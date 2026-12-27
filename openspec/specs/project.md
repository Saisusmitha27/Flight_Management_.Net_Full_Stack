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

### Angular (`src/app/`)

```text
src/app/
  core/
    guards/          # AuthGuard, AdminGuard
    interceptors/    # JwtInterceptor, ErrorInterceptor
    services/        # AuthService, ApiConfigService
  shared/
    components/      # NavbarComponent, FooterComponent, LoadingSpinnerComponent
    models/          # ApiResponse<T>, shared enums/interfaces
  features/
    auth/            # Login, Register
    home/            # Customer Landing Page
    flights/         # Search, Listing, Flight Details
    seats/           # Interactive Aircraft Seat Map & Reservation Countdown
    booking/         # Passenger Details, Summary, Confirmation
    payment/         # Razorpay Checkout & Result
    dashboard/       # Customer Dashboard (Bookings, Refunds, Profile)
    admin/           # Admin Dashboard (Stats, Flights, Bookings, Users, Payments)
```

### ASP.NET Core (`FlightTrust.API/`)

```text
FlightTrust.API/
  Controllers/
  Data/              # AppDbContext.cs
  Models/            # 9 shared EF Core entities
  DTOs/
  Services/
    Interfaces/
  Migrations/
  Program.cs
  appsettings.json
```

## 4. Shared Conventions & Consistency Rules

1. **Single Source of Truth**: `openspec/docs/FLIGHTTRUST-INTEGRATION-CONTRACTS.md` is the authoritative definition for all 9 database entities, all DTOs, and all API endpoints.
2. **Consistent ID Types**: `UserId`, `AirportId`, `FlightId`, `FlightSeatId`, `ReservationId`, `BookingId`, `BookingPassengerId`, `BookingSeatId`, and `PaymentId` are all `int` (SQL `INT IDENTITY(1,1)`), except `ReservationId` which is `Guid` (`UNIQUEIDENTIFIER`) to support unguessable reservation tokens.
3. **JSON Naming**: `camelCase` in JSON (ASP.NET Core default `System.Text.Json`), `PascalCase` in C# DTOs, `camelCase` in TypeScript interfaces.
4. **Dates & Money**: ISO 8601 UTC strings (`yyyy-MM-ddTHH:mm:ssZ`) for all date-times; `decimal(18,2)` on backend and `number` in TypeScript for monetary amounts.
5. **Standard API Wrapper**: All endpoints return `ApiResponse<T>` (`success`, `message`, `data`, `errors`).
