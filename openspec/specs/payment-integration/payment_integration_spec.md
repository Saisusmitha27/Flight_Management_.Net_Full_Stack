# Module 5: Payment Integration (`payment-integration`)

> **Authoritative Contracts**: Refer to [FLIGHTTRUST-INTEGRATION-CONTRACTS.md](../../../docs/FLIGHTTRUST-INTEGRATION-CONTRACTS.md) for exact entity, DTO, and API definitions.

## 1. Module Overview
Integrates Razorpay Test Mode for order creation, Angular Checkout, HMAC-SHA256 signature verification, and booking/seat status updates.

## 2. Functional Requirements
- Display Booking Summary (flight, seats, passenger count, fare breakdown) alongside Razorpay Checkout.
- Create Razorpay order on backend using `Booking.TotalAmount` (never trust frontend amount).
- Open Razorpay Checkout in Angular (UPI, Cards, NetBanking in Test Mode).
- Verify `razorpay_signature` using HMAC-SHA256 with backend `Razorpay:KeySecret`.
- On success: mark `PaymentStatus = "Successful"`, `BookingStatus = "Confirmed"`, `FlightSeat.SeatStatus = "Booked"`, `SeatReservation.IsReleased = true`.
- On failure: mark `PaymentStatus = "Failed"`, `BookingStatus = "Failed"`, release seats back to `"Available"`.

## 3. Database Dependencies
- `Payment`, `Booking`, `BookingSeat`, `FlightSeat`, `SeatReservation`, `Flight`.

## 4. DTOs & API Endpoints
- **DTOs**: `CreatePaymentOrderRequestDto`, `CreatePaymentOrderResponseDto`, `VerifyPaymentRequestDto`, `VerifyPaymentResponseDto`, `PaymentResponseDto`, `PaymentStatusDto`.
- **Endpoints** (`PaymentsController` `/api/payments`):
  - `POST /api/payments/create-order` (`[Authorize]`)
  - `POST /api/payments/verify` (`[Authorize]`)
  - `POST /api/payments/fail/{bookingId}` (`[Authorize]`)

## 5. Validation, Error Handling & Integration
- Invalid HMAC-SHA256 signature returns `400 Bad Request` and marks payment `Failed`.
- Duplicate payment for an already `Confirmed` booking returns `409 Conflict`.
- **Integration**: Consumes `bookingId` from Module 4; updates Module 4 `Booking` status.
