# Module 7: Admin Dashboard (`admin-dashboard`)

> **Authoritative Contracts**: Refer to [FLIGHTTRUST-INTEGRATION-CONTRACTS.md](../../../docs/FLIGHTTRUST-INTEGRATION-CONTRACTS.md) for exact entity, DTO, and API definitions.

## 1. Module Overview
Provides a dedicated deep-navy-and-white Admin Dashboard (`[Authorize(Roles = "Admin")]`) for operational monitoring and management of flights, bookings, users, and payments.

## 2. Functional Requirements
- **Sidebar**: `Dashboard`, `Manage Flights`, `Manage Bookings`, `Flight Status`, `Logout`.
- **Dynamic Statistics**: Total flights, total bookings, available seats, cancelled bookings, registered users, confirmed bookings, successful payments, total revenue.
- **Visualizations**: Flight Activity (booking & revenue trends) and Booking Statistics (Completed, Cancelled, Refunded) using pure HTML/CSS/SVG.
- **Recent Bookings & Quick Actions**: Add new flight, view all bookings, update flight status.

## 3. Database Dependencies
- Reads/aggregates across `Flight`, `Booking`, `FlightSeat`, `User`, `Payment`.

## 4. DTOs & API Endpoints
- **DTOs**: `AdminDashboardDto`, `AdminStatisticsDto`, `FlightActivityDto`, `BookingStatisticsDto`, `RecentBookingDto`, `AdminBookingDetailsDto`, `AdminUserDto`, `AdminPaymentDto`, `UpdateFlightStatusRequestDto`.
- **Endpoints** (`AdminController` `/api/admin`, all `[Authorize(Roles = "Admin")]`):
  - `GET /api/admin/dashboard`
  - `GET /api/admin/bookings`
  - `GET /api/admin/users`
  - `GET /api/admin/payments`
  - `PATCH /api/admin/flights/{flightId}/status`

## 5. Validation, Error Handling & Integration
- Non-Admin users receive `403 Forbidden`.
- **Integration**: Aggregates data from Modules 1, 2, 4, and 5.
