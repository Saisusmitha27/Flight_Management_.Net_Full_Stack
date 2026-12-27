# Module 6: User Dashboard (`user-dashboard`)

> **Authoritative Contracts**: Refer to [FLIGHTTRUST-INTEGRATION-CONTRACTS.md](../../../docs/FLIGHTTRUST-INTEGRATION-CONTRACTS.md) for exact entity, DTO, and API definitions.

## 1. Module Overview
Provides the authenticated customer's personal dashboard for viewing upcoming, completed, and cancelled bookings, booking details, refund statuses, and updating their profile.

## 2. Functional Requirements
- Navigation: `Home`, `Search Flights`, `My Bookings`, `Refunds`, `Profile`, `Logout`.
- Categorize bookings into Upcoming, Completed, and Cancelled.
- Allow cancelling eligible `Confirmed` upcoming bookings (triggers `BookingStatus = "Cancelled"`, `PaymentStatus = "Refunded"`, and releases seats).
- Enforce strict ownership: customers can only view/modify their own data.

## 3. Database Dependencies
- `User`, `Booking`, `Flight`, `Payment`, `BookingPassenger`, `BookingSeat`.

## 4. DTOs & API Endpoints
- **DTOs**: `UserDashboardDto`, `UserProfileDto`, `UpdateUserProfileRequestDto`, `MyBookingsResponseDto`, `BookingHistoryDto`, `UserBookingDetailsDto`, `RefundStatusDto`.
- **Endpoints** (`UserDashboardController` `/api/user`):
  - `GET /api/user/dashboard` (`[Authorize]`)
  - `GET /api/user/bookings` (`[Authorize]`)
  - `GET /api/user/refunds` (`[Authorize]`)
  - `PUT /api/user/profile` (`[Authorize]`)

## 5. Integration
- Consumes booking cancellation (`POST /api/bookings/{bookingId}/cancel`) and details (`GET /api/bookings/{bookingId}`) from Module 4, and auth profile from Module 1.
