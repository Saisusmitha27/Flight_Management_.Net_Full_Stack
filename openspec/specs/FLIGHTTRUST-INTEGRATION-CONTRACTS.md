# FlightTrust – Combined Integration Contracts (Database, DTOs & APIs)

> **Single Source of Truth**: All seven FlightTrust modules MUST use the exact entity names, property names, C# data types, SQL Server types, JSON property names, DTO structures, and API routes defined in this document.

---

## 1. Naming & Data Type Consistency Rules

- **Primary Keys**: All entity IDs use `int` (`INT IDENTITY(1,1)`), except `SeatReservation.ReservationId` which uses `Guid` (`UNIQUEIDENTIFIER`) to prevent reservation enumeration.
- **JSON Convention**: `camelCase` for all JSON properties (`System.Text.Json` default). C# DTOs use `PascalCase`; TypeScript interfaces use `camelCase`.
- **Monetary Values**: `decimal` (`DECIMAL(18,2)`) in C# and SQL Server; `number` in TypeScript. Currency is `"INR"`.
- **Date & Time**: `DateTime` (UTC) in C#, `DATETIME2` in SQL Server, ISO 8601 UTC strings (`"2026-12-30T08:30:00Z"`) in JSON.
- **Status Values**: Stored as `NVARCHAR(30)` strings in SQL Server and `string` in DTOs using exact agreed constants.

---

## 2. Standard API Response Structure

Every API endpoint returns `ApiResponse<T>`:

```json
{
  "success": true,
  "message": "Operation completed successfully.",
  "data": {},
  "errors": null
}
```

| Property | C# Type | JSON Property | Required | Description |
|---|---|---|---|---|
| `Success` | `bool` | `success` | Yes | `true` for 2xx responses, `false` otherwise |
| `Message` | `string` | `message` | Yes | Human-readable summary message |
| `Data` | `T?` | `data` | No | Payload object/array (null on error) |
| `Errors` | `List<string>?` | `errors` | No | Validation or error details (null on success) |

### Standard Error Status Codes
- `400 Bad Request`: Validation errors (`errors` array populated).
- `401 Unauthorized`: Missing, invalid, or expired JWT token.
- `403 Forbidden`: Authenticated user lacks required role (e.g., `Admin`).
- `404 Not Found`: Requested resource ID does not exist.
- `409 Conflict`: Duplicate email, seat already reserved/booked, or invalid state transition.
- `500 Internal Server Error`: Unhandled server error (handled by `GlobalExceptionMiddleware`).

---

## 3. Complete Database Schema (9 Shared Entities)

### 3.1 `User`
| Property | C# Type | SQL Type | Key / Constraint | Required | Default | Description |
|---|---|---|---|---|---|---|
| `UserId` | `int` | `INT IDENTITY(1,1)` | PK | Yes | Auto | Unique user identifier |
| `FullName` | `string` | `NVARCHAR(100)` | - | Yes | - | User's full name |
| `Email` | `string` | `NVARCHAR(150)` | UNIQUE INDEX | Yes | - | Login email |
| `PhoneNumber` | `string` | `NVARCHAR(20)` | - | Yes | - | Contact phone |
| `PasswordHash` | `string` | `NVARCHAR(500)` | - | Yes | - | BCrypt/PBKDF2 hash |
| `Role` | `string` | `NVARCHAR(20)` | - | Yes | `"Customer"` | `"Customer"` or `"Admin"` |
| `CreatedAt` | `DateTime` | `DATETIME2` | - | Yes | `GETUTCDATE()` | Account creation UTC |

### 3.2 `Airport`
| Property | C# Type | SQL Type | Key / Constraint | Required | Default | Description |
|---|---|---|---|---|---|---|
| `AirportId` | `int` | `INT IDENTITY(1,1)` | PK | Yes | Auto | Unique airport ID |
| `Code` | `string` | `NVARCHAR(10)` | UNIQUE INDEX | Yes | - | IATA code (e.g. `"DEL"`) |
| `Name` | `string` | `NVARCHAR(150)` | - | Yes | - | Airport name |
| `City` | `string` | `NVARCHAR(100)` | - | Yes | - | City name |
| `Country` | `string` | `NVARCHAR(100)` | - | Yes | - | Country name |

### 3.3 `Flight`
| Property | C# Type | SQL Type | Key / Constraint | Required | Default | Description |
|---|---|---|---|---|---|---|
| `FlightId` | `int` | `INT IDENTITY(1,1)` | PK | Yes | Auto | Unique flight ID |
| `FlightNumber` | `string` | `NVARCHAR(20)` | UNIQUE INDEX | Yes | - | e.g. `"FT-101"` |
| `AirlineName` | `string` | `NVARCHAR(100)` | - | Yes | - | Airline name |
| `DepartureAirportId` | `int` | `INT` | FK -> `Airport.AirportId` | Yes | - | Origin airport |
| `ArrivalAirportId` | `int` | `INT` | FK -> `Airport.AirportId` | Yes | - | Destination airport |
| `DepartureDateTime` | `DateTime` | `DATETIME2` | INDEX | Yes | - | Scheduled departure UTC |
| `ArrivalDateTime` | `DateTime` | `DATETIME2` | - | Yes | - | Scheduled arrival UTC |
| `BasePrice` | `decimal` | `DECIMAL(18,2)` | - | Yes | - | Base Economy fare |
| `TotalSeats` | `int` | `INT` | - | Yes | - | Total seat count |
| `AvailableSeats` | `int` | `INT` | - | Yes | - | Currently available seats |
| `FlightStatus` | `string` | `NVARCHAR(30)` | - | Yes | `"Scheduled"` | `"Scheduled"`, `"Delayed"`, `"Cancelled"`, `"Completed"` |

### 3.4 `FlightSeat`
| Property | C# Type | SQL Type | Key / Constraint | Required | Default | Description |
|---|---|---|---|---|---|---|
| `FlightSeatId` | `int` | `INT IDENTITY(1,1)` | PK | Yes | Auto | Unique seat ID |
| `FlightId` | `int` | `INT` | FK -> `Flight.FlightId`, UNIQUE(`FlightId`,`SeatNumber`) | Yes | - | Parent flight |
| `SeatNumber` | `string` | `NVARCHAR(10)` | - | Yes | - | e.g. `"12A"` |
| `RowNumber` | `int` | `INT` | - | Yes | - | Aircraft row (1..N) |
| `ColumnLetter` | `string` | `NVARCHAR(2)` | - | Yes | - | `"A"`..`"F"` |
| `SeatClass` | `string` | `NVARCHAR(20)` | - | Yes | `"Economy"` | `"Economy"`, `"Business"`, `"First"` |
| `SeatPrice` | `decimal` | `DECIMAL(18,2)` | - | Yes | `0.00` | Extra seat charge |
| `SeatStatus` | `string` | `NVARCHAR(20)` | - | Yes | `"Available"` | `"Available"`, `"Reserved"`, `"Booked"` |

### 3.5 `SeatReservation`
| Property | C# Type | SQL Type | Key / Constraint | Required | Default | Description |
|---|---|---|---|---|---|---|
| `ReservationId` | `Guid` | `UNIQUEIDENTIFIER` | PK | Yes | `NEWID()` | Reservation token |
| `UserId` | `int` | `INT` | FK -> `User.UserId` | Yes | - | Reserving user |
| `FlightId` | `int` | `INT` | FK -> `Flight.FlightId` | Yes | - | Target flight |
| `FlightSeatId` | `int` | `INT` | FK -> `FlightSeat.FlightSeatId` | Yes | - | Reserved seat |
| `ReservedAt` | `DateTime` | `DATETIME2` | - | Yes | `GETUTCDATE()` | Reservation start |
| `ExpiresAt` | `DateTime` | `DATETIME2` | INDEX | Yes | - | `ReservedAt + 10 min` |
| `IsReleased` | `bool` | `BIT` | - | Yes | `0` | True if released/booked |

### 3.6 `Booking`
| Property | C# Type | SQL Type | Key / Constraint | Required | Default | Description |
|---|---|---|---|---|---|---|
| `BookingId` | `int` | `INT IDENTITY(1,1)` | PK | Yes | Auto | Unique booking ID |
| `BookingReference` | `string` | `NVARCHAR(20)` | UNIQUE INDEX | Yes | - | e.g. `"FT-2026-849201"` |
| `UserId` | `int` | `INT` | FK -> `User.UserId` | Yes | - | Customer ID |
| `FlightId` | `int` | `INT` | FK -> `Flight.FlightId` | Yes | - | Booked flight |
| `BaseFare` | `decimal` | `DECIMAL(18,2)` | - | Yes | - | Flight base * passengers |
| `SeatCharges` | `decimal` | `DECIMAL(18,2)` | - | Yes | - | Sum of seat prices |
| `TaxesAndFees` | `decimal` | `DECIMAL(18,2)` | - | Yes | - | Calculated taxes (e.g. 12%) |
| `TotalAmount` | `decimal` | `DECIMAL(18,2)` | - | Yes | - | Final backend total |
| `BookingStatus` | `string` | `NVARCHAR(20)` | - | Yes | `"Pending"` | `"Pending"`, `"Confirmed"`, `"Cancelled"`, `"Failed"` |
| `BookingDate` | `DateTime` | `DATETIME2` | - | Yes | `GETUTCDATE()` | Creation timestamp |

### 3.7 `BookingPassenger`
| Property | C# Type | SQL Type | Key / Constraint | Required | Default | Description |
|---|---|---|---|---|---|---|
| `BookingPassengerId` | `int` | `INT IDENTITY(1,1)` | PK | Yes | Auto | Passenger record ID |
| `BookingId` | `int` | `INT` | FK -> `Booking.BookingId` | Yes | - | Parent booking |
| `FullName` | `string` | `NVARCHAR(100)` | - | Yes | - | Passenger full name |
| `Age` | `int` | `INT` | - | Yes | - | Passenger age |
| `Gender` | `string` | `NVARCHAR(20)` | - | Yes | - | `"Male"`, `"Female"`, `"Other"` |
| `Email` | `string` | `NVARCHAR(150)` | - | Yes | - | Contact email |
| `PhoneNumber` | `string` | `NVARCHAR(20)` | - | Yes | - | Contact phone |

### 3.8 `BookingSeat`
| Property | C# Type | SQL Type | Key / Constraint | Required | Default | Description |
|---|---|---|---|---|---|---|
| `BookingSeatId` | `int` | `INT IDENTITY(1,1)` | PK | Yes | Auto | Junction record ID |
| `BookingId` | `int` | `INT` | FK -> `Booking.BookingId` | Yes | - | Parent booking |
| `FlightSeatId` | `int` | `INT` | FK -> `FlightSeat.FlightSeatId` | Yes | - | Booked seat |
| `SeatNumber` | `string` | `NVARCHAR(10)` | - | Yes | - | Snapshot of seat number |
| `SeatPrice` | `decimal` | `DECIMAL(18,2)` | - | Yes | - | Snapshot of seat price |

### 3.9 `Payment`
| Property | C# Type | SQL Type | Key / Constraint | Required | Default | Description |
|---|---|---|---|---|---|---|
| `PaymentId` | `int` | `INT IDENTITY(1,1)` | PK | Yes | Auto | Unique payment ID |
| `BookingId` | `int` | `INT` | FK -> `Booking.BookingId` | Yes | - | Associated booking |
| `RazorpayOrderId` | `string` | `NVARCHAR(100)` | INDEX | Yes | - | Razorpay order ID |
| `RazorpayPaymentId` | `string?` | `NVARCHAR(100)` | - | No | `NULL` | Razorpay payment ID |
| `Amount` | `decimal` | `DECIMAL(18,2)` | - | Yes | - | Payment amount |
| `Currency` | `string` | `NVARCHAR(10)` | - | Yes | `"INR"` | Currency code |
| `PaymentStatus` | `string` | `NVARCHAR(20)` | - | Yes | `"Pending"` | `"Pending"`, `"Successful"`, `"Failed"`, `"Refunded"` |
| `PaymentMethod` | `string?` | `NVARCHAR(50)` | - | No | `NULL` | e.g. `"UPI"`, `"Card"` |
| `PaymentDate` | `DateTime` | `DATETIME2` | - | Yes | `GETUTCDATE()` | Transaction timestamp |

### Entity Relationships Summary
- `User` 1 -> * `Booking`
- `Airport` 1 -> * `Flight` (as `DepartureAirport` and `ArrivalAirport`, `OnDelete(DeleteBehavior.Restrict)`)
- `Flight` 1 -> * `FlightSeat`
- `Flight` 1 -> * `Booking`
- `FlightSeat` 1 -> * `SeatReservation`
- `Booking` 1 -> * `BookingPassenger`
- `Booking` 1 -> * `BookingSeat`
- `Booking` 1 -> * `Payment`

---

## 4. Complete DTO Contracts

### 4.1 Auth DTOs (`DTOs/Auth/`)
- **`RegisterRequestDto`**: `FullName` (`string`, req, max 100), `Email` (`string`, req, email), `PhoneNumber` (`string`, req, max 20), `Password` (`string`, req, min 6), `ConfirmPassword` (`string`, req, matches Password).
- **`RegisterResponseDto`**: `UserId` (`int`), `FullName` (`string`), `Email` (`string`), `Role` (`string`).
- **`LoginRequestDto`**: `Email` (`string`, req, email), `Password` (`string`, req).
- **`LoginResponseDto`**: `Token` (`string`), `ExpiresAt` (`DateTime`), `User` (`AuthUserDto`).
- **`AuthUserDto`**: `UserId` (`int`), `FullName` (`string`), `Email` (`string`), `Role` (`string`).
- **`UserProfileDto`**: `UserId` (`int`), `FullName` (`string`), `Email` (`string`), `PhoneNumber` (`string`), `Role` (`string`), `CreatedAt` (`DateTime`).

### 4.2 Flight & Airport DTOs (`DTOs/Flight/`)
- **`AirportDto`**: `AirportId` (`int`), `Code` (`string`), `Name` (`string`), `City` (`string`), `Country` (`string`).
- **`FlightSearchRequestDto`**: `TripType` (`string`: `"OneWay"`|`RoundTrip`), `DepartureAirportId` (`int`, req), `ArrivalAirportId` (`int`, req, != DepartureAirportId), `DepartureDate` (`DateTime`, req), `ReturnDate` (`DateTime?`), `Passengers` (`int`, req, 1..9), `TravelClass` (`string`, req).
- **`FlightResponseDto`**: `FlightId` (`int`), `FlightNumber` (`string`), `AirlineName` (`string`), `DepartureAirportCode` (`string`), `DepartureAirportName` (`string`), `DepartureCity` (`string`), `ArrivalAirportCode` (`string`), `ArrivalAirportName` (`string`), `ArrivalCity` (`string`), `DepartureDateTime` (`DateTime`), `ArrivalDateTime` (`DateTime`), `DurationMinutes` (`int`), `BasePrice` (`decimal`), `AvailableSeats` (`int`), `FlightStatus` (`string`).
- **`FlightListResponseDto`**: `Flights` (`List<FlightResponseDto>`), `TotalCount` (`int`).
- **`FlightDetailsDto`**: Extends `FlightResponseDto` with `TotalSeats` (`int`), `TravelClass` (`string`), `TicketPrice` (`decimal`).
- **`CreateFlightRequestDto`**: `FlightNumber` (`string`, req), `AirlineName` (`string`, req), `DepartureAirportId` (`int`, req), `ArrivalAirportId` (`int`, req), `DepartureDateTime` (`DateTime`, req), `ArrivalDateTime` (`DateTime`, req), `BasePrice` (`decimal`, req, > 0), `TotalSeats` (`int`, req, > 0).
- **`UpdateFlightRequestDto`**: Same as `CreateFlightRequestDto` plus `FlightStatus` (`string`, req).
- **`FlightAvailabilityDto`**: `FlightId` (`int`), `TotalSeats` (`int`), `AvailableSeats` (`int`), `FlightStatus` (`string`).

### 4.3 Seat Selection DTOs (`DTOs/Seat/`)
- **`SeatDto`**: `FlightSeatId` (`int`), `SeatNumber` (`string`), `RowNumber` (`int`), `ColumnLetter` (`string`), `SeatClass` (`string`), `SeatPrice` (`decimal`), `SeatStatus` (`string`).
- **`FlightSeatLayoutDto`**: `FlightId` (`int`), `FlightNumber` (`string`), `AirlineName` (`string`), `DepartureAirportCode` (`string`), `ArrivalAirportCode` (`string`), `DepartureDateTime` (`DateTime`), `BasePrice` (`decimal`), `Seats` (`List<SeatDto>`).
- **`SeatReservationRequestDto`**: `FlightId` (`int`, req), `FlightSeatIds` (`List<int>`, req, min 1).
- **`SelectedSeatDto`**: `FlightSeatId` (`int`), `SeatNumber` (`string`), `SeatClass` (`string`), `SeatPrice` (`decimal`).
- **`SeatReservationResponseDto`**: `ReservationId` (`Guid`), `FlightId` (`int`), `ExpiresAt` (`DateTime`), `SelectedSeats` (`List<SelectedSeatDto>`), `TotalSeatCharges` (`decimal`).
- **`SeatSelectionRequestDto`**: `FlightId` (`int`), `FlightSeatIds` (`List<int>`).
- **`SeatReleaseRequestDto`**: `ReservationId` (`Guid`, req).
- **`SeatAvailabilityResponseDto`**: `FlightId` (`int`), `AvailableCount` (`int`), `ReservedCount` (`int`), `BookedCount` (`int`).

### 4.4 Booking DTOs (`DTOs/Booking/`)
- **`BookingPassengerDto`**: `FullName` (`string`, req), `Age` (`int`, req, 1..120), `Gender` (`string`, req), `Email` (`string`, req, email), `PhoneNumber` (`string`, req).
- **`BookingSeatDto`**: `FlightSeatId` (`int`), `SeatNumber` (`string`), `SeatPrice` (`decimal`).
- **`CreateBookingRequestDto`**: `FlightId` (`int`, req), `ReservationId` (`Guid`, req), `FlightSeatIds` (`List<int>`, req), `Passengers` (`List<BookingPassengerDto>`, req, count == FlightSeatIds.Count).
- **`BookingResponseDto`**: `BookingId` (`int`), `BookingReference` (`string`), `FlightId` (`int`), `BaseFare` (`decimal`), `SeatCharges` (`decimal`), `TaxesAndFees` (`decimal`), `TotalAmount` (`decimal`), `BookingStatus` (`string`), `BookingDate` (`DateTime`).
- **`BookingSummaryDto`**: `BookingId` (`int`), `BookingReference` (`string`), `AirlineName` (`string`), `FlightNumber` (`string`), `DepartureAirportCode` (`string`), `ArrivalAirportCode` (`string`), `DepartureDateTime` (`DateTime`), `ArrivalDateTime` (`DateTime`), `PassengerCount` (`int`), `Seats` (`List<BookingSeatDto>`), `BaseFare` (`decimal`), `SeatCharges` (`decimal`), `TaxesAndFees` (`decimal`), `TotalAmount` (`decimal`).
- **`BookingDetailsDto`**: Extends `BookingSummaryDto` with `BookingStatus` (`string`), `BookingDate` (`DateTime`), `Passengers` (`List<BookingPassengerDto>`), `PaymentStatus` (`string`), `RazorpayPaymentId` (`string?`).
- **`BookingHistoryDto`**: `BookingId` (`int`), `BookingReference` (`string`), `FlightNumber` (`string`), `AirlineName` (`string`), `Route` (`string`), `DepartureDateTime` (`DateTime`), `TotalAmount` (`decimal`), `BookingStatus` (`string`), `PaymentStatus` (`string`), `BookingDate` (`DateTime`).
- **`CancelBookingRequestDto`**: `Reason` (`string?`).
- **`BookingConfirmationDto`**: `BookingId` (`int`), `BookingReference` (`string`), `BookingStatus` (`string`), `CustomerName` (`string`), `CustomerEmail` (`string`), `FlightNumber` (`string`), `AirlineName` (`string`), `DepartureAirport` (`string`), `ArrivalAirport` (`string`), `DepartureDateTime` (`DateTime`), `ArrivalDateTime` (`DateTime`), `Seats` (`List<BookingSeatDto>`), `Passengers` (`List<BookingPassengerDto>`), `TotalAmount` (`decimal`), `PaymentStatus` (`string`), `RazorpayPaymentId` (`string`).

### 4.5 Payment DTOs (`DTOs/Payment/`)
- **`CreatePaymentOrderRequestDto`**: `BookingId` (`int`, req). *(Amount is NEVER sent by Angular; backend reads `Booking.TotalAmount`.)*
- **`CreatePaymentOrderResponseDto`**: `PaymentId` (`int`), `BookingId` (`int`), `RazorpayOrderId` (`string`), `RazorpayKeyId` (`string`), `Amount` (`decimal`), `AmountInPaise` (`long`), `Currency` (`string`).
- **`VerifyPaymentRequestDto`**: `BookingId` (`int`, req), `RazorpayOrderId` (`string`, req), `RazorpayPaymentId` (`string`, req), `RazorpaySignature` (`string`, req).
- **`VerifyPaymentResponseDto`**: `PaymentId` (`int`), `BookingId` (`int`), `BookingReference` (`string`), `PaymentStatus` (`string`), `BookingStatus` (`string`), `RazorpayPaymentId` (`string`).
- **`PaymentResponseDto`**: `PaymentId` (`int`), `BookingId` (`int`), `RazorpayOrderId` (`string`), `RazorpayPaymentId` (`string?`), `Amount` (`decimal`), `Currency` (`string`), `PaymentStatus` (`string`), `PaymentMethod` (`string?`), `PaymentDate` (`DateTime`).
- **`PaymentStatusDto`**: `BookingId` (`int`), `PaymentStatus` (`string`), `Amount` (`decimal`).

### 4.6 User Dashboard DTOs (`DTOs/User/`)
- **`UpdateUserProfileRequestDto`**: `FullName` (`string`, req), `PhoneNumber` (`string`, req).
- **`MyBookingsResponseDto`**: `Upcoming` (`List<BookingHistoryDto>`), `Completed` (`List<BookingHistoryDto>`), `Cancelled` (`List<BookingHistoryDto>`).
- **`UserBookingDetailsDto`**: Alias/same shape as `BookingDetailsDto`.
- **`RefundStatusDto`**: `BookingId` (`int`), `BookingReference` (`string`), `Amount` (`decimal`), `PaymentStatus` (`string`), `BookingStatus` (`string`), `UpdatedAt` (`DateTime`).
- **`UserDashboardDto`**: `Profile` (`UserProfileDto`), `Bookings` (`MyBookingsResponseDto`), `Refunds` (`List<RefundStatusDto>`).

### 4.7 Admin Dashboard DTOs (`DTOs/Admin/`)
- **`AdminStatisticsDto`**: `TotalFlights` (`int`), `TotalBookings` (`int`), `AvailableSeats` (`int`), `CancelledBookings` (`int`), `RegisteredUsers` (`int`), `ConfirmedBookings` (`int`), `SuccessfulPayments` (`int`), `TotalRevenue` (`decimal`).
- **`FlightActivityDto`**: `Date` (`string`), `BookingsCount` (`int`), `Revenue` (`decimal`).
- **`BookingStatisticsDto`**: `CompletedBookings` (`int`), `CancelledBookings` (`int`), `RefundedBookings` (`int`).
- **`RecentBookingDto`**: `BookingId` (`int`), `BookingReference` (`string`), `CustomerName` (`string`), `CustomerEmail` (`string`), `FlightNumber` (`string`), `TravelDate` (`DateTime`), `TotalAmount` (`decimal`), `BookingStatus` (`string`).
- **`AdminDashboardDto`**: `Statistics` (`AdminStatisticsDto`), `FlightActivity` (`List<FlightActivityDto>`), `BookingStatistics` (`BookingStatisticsDto`), `RecentBookings` (`List<RecentBookingDto>`).
- **`AdminBookingDetailsDto`**: `BookingId` (`int`), `BookingReference` (`string`), `CustomerName` (`string`), `CustomerEmail` (`string`), `FlightNumber` (`string`), `Route` (`string`), `TotalAmount` (`decimal`), `BookingStatus` (`string`), `PaymentStatus` (`string`), `BookingDate` (`DateTime`).
- **`AdminUserDto`**: `UserId` (`int`), `FullName` (`string`), `Email` (`string`), `PhoneNumber` (`string`), `Role` (`string`), `TotalBookings` (`int`), `CreatedAt` (`DateTime`).
- **`AdminPaymentDto`**: `PaymentId` (`int`), `BookingReference` (`string`), `CustomerName` (`string`), `RazorpayOrderId` (`string`), `RazorpayPaymentId` (`string?`), `Amount` (`decimal`), `PaymentStatus` (`string`), `PaymentDate` (`DateTime`).
- **`UpdateFlightStatusRequestDto`**: `FlightStatus` (`string`, req).

---

## 5. Complete API Contracts

### 5.1 Authentication (`AuthController` - `/api/auth`)
| Method | Route | Auth | Request DTO | Response DTO (`ApiResponse<T>`) |
|---|---|---|---|---|
| `POST` | `/api/auth/register` | Public | `RegisterRequestDto` | `RegisterResponseDto` (201) |
| `POST` | `/api/auth/login` | Public | `LoginRequestDto` | `LoginResponseDto` (200) |
| `GET` | `/api/auth/me` | `[Authorize]` | - | `UserProfileDto` (200) |

### 5.2 Flights & Airports (`FlightsController` - `/api/flights`, `AirportsController` - `/api/airports`)
| Method | Route | Auth | Request DTO | Response DTO (`ApiResponse<T>`) |
|---|---|---|---|---|
| `GET` | `/api/airports` | Public | - | `List<AirportDto>` (200) |
| `GET` | `/api/flights/upcoming` | `[Authorize]` | - | `FlightListResponseDto` (200) |
| `POST` | `/api/flights/search` | `[Authorize]` | `FlightSearchRequestDto` | `FlightListResponseDto` (200) |
| `GET` | `/api/flights/{flightId}` | `[Authorize]` | - | `FlightDetailsDto` (200) |
| `POST` | `/api/flights` | `[Authorize(Roles="Admin")]` | `CreateFlightRequestDto` | `FlightDetailsDto` (201) |
| `PUT` | `/api/flights/{flightId}` | `[Authorize(Roles="Admin")]` | `UpdateFlightRequestDto` | `FlightDetailsDto` (200) |
| `DELETE` | `/api/flights/{flightId}` | `[Authorize(Roles="Admin")]` | - | `object` (200) |

### 5.3 Seat Selection (`SeatsController` - `/api/seats`)
| Method | Route | Auth | Request DTO | Response DTO (`ApiResponse<T>`) |
|---|---|---|---|---|
| `GET` | `/api/seats/flight/{flightId}` | `[Authorize]` | - | `FlightSeatLayoutDto` (200) |
| `POST` | `/api/seats/reserve` | `[Authorize]` | `SeatReservationRequestDto` | `SeatReservationResponseDto` (200) |
| `POST` | `/api/seats/release` | `[Authorize]` | `SeatReleaseRequestDto` | `object` (200) |
| `GET` | `/api/seats/availability/{flightId}` | `[Authorize]` | - | `SeatAvailabilityResponseDto` (200) |

### 5.4 Booking Management (`BookingsController` - `/api/bookings`)
| Method | Route | Auth | Request DTO | Response DTO (`ApiResponse<T>`) |
|---|---|---|---|---|
| `POST` | `/api/bookings` | `[Authorize]` | `CreateBookingRequestDto` | `BookingResponseDto` (201) |
| `GET` | `/api/bookings/{bookingId}/summary` | `[Authorize]` | - | `BookingSummaryDto` (200) |
| `GET` | `/api/bookings/{bookingId}/confirmation` | `[Authorize]` | - | `BookingConfirmationDto` (200) |
| `GET` | `/api/bookings/{bookingId}` | `[Authorize]` | - | `BookingDetailsDto` (200) |
| `POST` | `/api/bookings/{bookingId}/cancel` | `[Authorize]` | `CancelBookingRequestDto` | `BookingDetailsDto` (200) |

### 5.5 Payment Integration (`PaymentsController` - `/api/payments`)
| Method | Route | Auth | Request DTO | Response DTO (`ApiResponse<T>`) |
|---|---|---|---|---|
| `POST` | `/api/payments/create-order` | `[Authorize]` | `CreatePaymentOrderRequestDto` | `CreatePaymentOrderResponseDto` (200) |
| `POST` | `/api/payments/verify` | `[Authorize]` | `VerifyPaymentRequestDto` | `VerifyPaymentResponseDto` (200) |
| `POST` | `/api/payments/fail/{bookingId}` | `[Authorize]` | - | `PaymentStatusDto` (200) |

### 5.6 User Dashboard (`UserDashboardController` - `/api/user`)
| Method | Route | Auth | Request DTO | Response DTO (`ApiResponse<T>`) |
|---|---|---|---|---|
| `GET` | `/api/user/dashboard` | `[Authorize]` | - | `UserDashboardDto` (200) |
| `GET` | `/api/user/bookings` | `[Authorize]` | - | `MyBookingsResponseDto` (200) |
| `GET` | `/api/user/refunds` | `[Authorize]` | - | `List<RefundStatusDto>` (200) |
| `PUT` | `/api/user/profile` | `[Authorize]` | `UpdateUserProfileRequestDto` | `UserProfileDto` (200) |

### 5.7 Admin Dashboard (`AdminController` - `/api/admin`)
| Method | Route | Auth | Request DTO | Response DTO (`ApiResponse<T>`) |
|---|---|---|---|---|
| `GET` | `/api/admin/dashboard` | `[Authorize(Roles="Admin")]` | - | `AdminDashboardDto` (200) |
| `GET` | `/api/admin/bookings` | `[Authorize(Roles="Admin")]` | - | `List<AdminBookingDetailsDto>` (200) |
| `GET` | `/api/admin/users` | `[Authorize(Roles="Admin")]` | - | `List<AdminUserDto>` (200) |
| `GET` | `/api/admin/payments` | `[Authorize(Roles="Admin")]` | - | `List<AdminPaymentDto>` (200) |
| `PATCH` | `/api/admin/flights/{flightId}/status` | `[Authorize(Roles="Admin")]` | `UpdateFlightStatusRequestDto` | `FlightDetailsDto` (200) |

---

## 6. Module-to-Module Integration Contracts

| Sending Module | Receiving Module | Data Transferred |
|---|---|---|
| **Module 1 (Auth)** | All Protected Modules | `Authorization: Bearer {token}` + `AuthUserDto` (`userId`, `role`) |
| **Module 2 (Flight Search)** | **Module 3 (Seat Selection)** | `flightId` via route `/seats/:flightId` |
| **Module 3 (Seat Selection)** | **Module 4 (Booking)** | `flightId`, `reservationId`, `flightSeatIds` via router state / query |
| **Module 4 (Booking)** | **Module 5 (Payment)** | `bookingId` via route `/payment/:bookingId`; Payment reads `BookingSummaryDto` & `Booking.TotalAmount` |
| **Module 5 (Payment)** | **Module 4 (Booking)** | Signature verification updates `Booking.BookingStatus` (`Confirmed` or `Failed`) and releases `SeatReservation` |
| **Module 4 & 5** | **Module 6 (User Dashboard)** | `MyBookingsResponseDto`, `BookingDetailsDto`, `RefundStatusDto` |
| **Module 2, 4, 5** | **Module 7 (Admin Dashboard)** | `AdminDashboardDto`, `AdminBookingDetailsDto`, `AdminUserDto`, `AdminPaymentDto` |

## 7. Implemented Contracts: `feature/flighttrust-pr-ready`

The route tables in Sections 5.2 and 5.3 describe the wider team contract. For this branch, the following endpoints are the implemented Flight Search and Seat Selection API. They return direct DTO payloads (or `ProblemDetails` on failure), not the `ApiResponse<T>` wrapper.

The Angular `ApiConfigService` uses `http://localhost:5049/api`. The backend `https` launch profile exposes HTTP on port `5049` and HTTPS on port `7046`.

### 7.1 Flight Search

| Method | Route | Request | Success response | Validation/errors |
|---|---|---|---|---|
| `GET` | `/api/Flights/locations` | - | `FlightRouteDto[]` (`source`, `destination`) | `503` if the flight database is unavailable |
| `GET` | `/api/Flights/search?Source={source}&Destination={destination}&DepartureDate={date}&Passengers={count}` | Query parameters | `FlightSearchResponseDto[]` | `400` for invalid route/date/passenger count; `500` for an unexpected search error |

Search requires different non-empty source and destination values, a non-past departure date, and 1-9 passengers. The selected `flightId` and passenger count continue to the Angular route `/seat-selection/:flightId`.

### 7.2 Seat Selection

| Method | Route | Request | Success response | Validation/errors |
|---|---|---|---|---|
| `GET` | `/api/flights/{flightId}/seats` | - | `SeatDto[]` | `400` for a non-positive flight ID; `503` if seat inventory is unavailable |
| `POST` | `/api/seat-reservations` | `SeatReservationRequestDto` (`flightId`, `assignments[]` of `seatId` and `passengerNumber`) | `SeatReservationDto` (`reservationId`, `flightId`, `expiresAtUtc`, `totalPrice`, `assignments[]`) with `201` | `400` invalid request; `404` missing flight/seat; `409` unavailable seats; `503` database unavailable |
| `PUT` | `/api/seat-reservations/{reservationId}/assignments` | `UpdateSeatSelectionRequestDto` (`assignments[]`) | Updated `SeatReservationDto` (`200`) | `400`, `404`, `409`, `410` for expired reservation, or `503` |
| `DELETE` | `/api/seat-reservations/{reservationId}` | - | No content (`204`) | `404`, `409`, or `503` |

Reservation IDs are GUIDs; seat and flight IDs are integers. The migration `AddSeatSelectionTables` creates only `Seats` and `SeatReservations` (and their index/foreign key). `Flights` is mapped to the existing `Flights` table and excluded from migrations. The migration does not create or drop the existing `Users` or `Payments` tables.

### 7.3 Booking and Payment Boundary

After a seat reservation, the Angular app carries the selected flight, passenger count, reservation ID, expiry, seat assignments, and total through the `/booking/:flightId` review handoff. This branch's Booking page is review-only and does not call a backend Booking API or claim payment success. The existing Authentication and Payment modules from the target repository's `main` are retained and are not implemented or modified by this feature branch.
