# Proposal: FlightTrust – Flight Booking and Management System

## Why

FlightTrust is a full-stack online flight reservation and management platform built collaboratively by three developers across seven functional modules. Establishing complete, consistent OpenSpec specifications and a single authoritative integration contract before implementation prevents cross-module integration mismatches (such as inconsistent DTO property names, mismatched ID types, or unclear API boundaries).

## What Changes

- Introduce the complete **FlightTrust** platform specification covering:
   - **Frontend**: Angular 22 standalone components, TypeScript, pure HTML & CSS (no Bootstrap, Tailwind, Angular Material, or external UI frameworks), Reactive Forms, HttpClient, HTTP Interceptors, and Route Guards.
   - **Backend**: ASP.NET Core Web API (.NET), C#, Entity Framework Core Code First, Microsoft SQL Server, JWT Bearer Authentication, Role-based Authorization (`Customer`, `Admin`), and Razorpay Test Mode integration.

- Establish one shared database schema with 9 core entities (`User`, `Airport`, `Flight`, `FlightSeat`, `SeatReservation`, `Booking`, `BookingPassenger`, `BookingSeat`, `Payment`).
- Establish one authoritative combined integration contract document (`openspec/specs/FLIGHTTRUST-INTEGRATION-CONTRACTS.md`) defining all database entities, DTOs, API endpoints, standard response wrappers, and module-to-module data exchanges.

## Capabilities

### New Capabilities

- `user-auth`: User registration, login, logout, password hashing, JWT generation/validation, Bearer authentication, and Customer/Admin role-based authorization.
- `flight-search`: Customer landing page with automatic upcoming flight listing, flight search with airport swap and validation, flight details, and admin flight/airport/schedule management.
- `seat-selection`: Interactive aircraft seat map (rows, columns, aisle spacing, seat categories/statuses), 10-minute temporary seat reservations with SQL Server transactions, and expiry/release handling.
- `booking-management`: Multi-passenger booking creation, backend fare calculation, unique booking reference generation, Pending/Confirmed/Cancelled/Failed lifecycle, booking cancellation, and booking confirmation page.
- `payment-integration`: Razorpay Test Mode order creation, Angular Checkout integration, HMAC-SHA256 signature verification, payment status tracking, and seat release on failure.
- `user-dashboard`: Customer dashboard for profile management, upcoming/completed/cancelled booking history, booking details, cancellation, and refund status.
- `admin-dashboard`: Deep-navy-and-white Admin Dashboard with dynamic statistics, flight activity trends, booking statistics, recent bookings, quick actions, and management of flights, bookings, users, and payments.

### Modified Capabilities

<!-- None: greenfield project -->

## Impact

- **Backend (`backend/Flight_backend/Flight_backend`)**: ASP.NET Core Web API project with `Controllers/`, `Data/`, `Models/`, `DTOs/`, `Services/`, and `Migrations/`.
- **Frontend (`frontend/frontend_flight`)**: Angular 22 project with `core/` and `features/` (`auth`, `home`, `flight-search`, `seat-selection`, `booking`, `payment`).
- **Database**: Microsoft SQL Server local instance via EF Core Code First.
- **External Services**: Razorpay Test Mode APIs (order creation & signature verification).

## Current Feature Branch Scope

The PR-ready feature branch contributes Flight Search and Seat Selection, including the booking-review handoff and a migration limited to the `Seats` and `SeatReservations` tables. Authentication and Payment remain the existing teammate-owned modules from the target repository's `main`; this feature does not introduce or replace them. The implemented API routes and frontend API base URL are recorded in [the integration contract](./FLIGHTTRUST-INTEGRATION-CONTRACTS.md).
