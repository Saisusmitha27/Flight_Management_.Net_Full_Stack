export interface BookingSeatDto {
  flightSeatId: number;
  seatNumber: string;
  seatPrice: number;
}

export interface BookingSummaryDto {
  bookingId: number;
  bookingReference: string;
  airlineName: string;
  flightNumber: string;
  departureAirportCode: string;
  arrivalAirportCode: string;
  departureDateTime: string;
  arrivalDateTime: string;
  passengerCount: number;
  seats: BookingSeatDto[];
  baseFare: number;
  seatCharges: number;
  taxesAndFees: number;
  totalAmount: number;
}

export interface CreatePaymentOrderRequestDto {
  bookingId: number;
}

export interface CreatePaymentOrderResponseDto {
  paymentId: number;
  bookingId: number;
  razorpayOrderId: string;
  razorpayKeyId: string;
  amount: number;
  amountInPaise: number;
  currency: string;
}

export interface VerifyPaymentRequestDto {
  bookingId: number;
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
}

export interface VerifyPaymentResponseDto {
  paymentId: number;
  bookingId: number;
  bookingReference: string;
  paymentStatus: string;
  bookingStatus: string;
  razorpayPaymentId: string;
}

export interface PaymentStatusDto {
  bookingId: number;
  paymentStatus: string;
  amount: number;
}
