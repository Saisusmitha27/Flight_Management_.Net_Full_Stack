export type SeatCategory = 'Economy' | 'PremiumEconomy' | 'Business';
export type SeatStatus = 'Available' | 'Reserved' | 'Booked';

export interface SelectedFlightContext {
  flightId: number;
  flightNumber?: string;
  source?: string;
  destination?: string;
  departureTime?: string;
  arrivalTime?: string;
  departureDate?: string;
  passengers?: number;
  price?: number;
  availableSeats?: number;
}

export interface Seat {
  id: number;
  flightId: number;
  seatNumber: string;
  rowNumber: number;
  columnNumber: number;
  columnLabel: string;
  category: SeatCategory;
  price: number;
  status: SeatStatus;
  passengerNumber: number | null;
}

export interface SeatAssignment {
  seatId: number;
  seatNumber: string;
  passengerNumber: number;
  category: SeatCategory;
  price: number;
}

export interface SeatAssignmentRequest {
  seatId: number;
  passengerNumber: number;
}

export interface SeatReservationRequest {
  flightId: number;
  assignments: SeatAssignmentRequest[];
}

export interface UpdateSeatSelectionRequest {
  assignments: SeatAssignmentRequest[];
}

export interface SeatReservation {
  reservationId: string;
  flightId: number;
  expiresAtUtc: string;
  totalPrice: number;
  assignments: SeatAssignment[];
}

export interface SeatSelectionHandoff {
  flight: SelectedFlightContext;
  reservationId: string;
  expiresAtUtc: string;
  totalPrice: number;
  assignments: SeatAssignment[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

export function isSeatSelectionHandoff(
  value: unknown,
): value is SeatSelectionHandoff {
  if (
    !isRecord(value) ||
    !isRecord(value['flight']) ||
    !Array.isArray(value['assignments'])
  ) {
    return false;
  }

  const flight = value['flight'];
  const assignments = value['assignments'];
  return (
    Number.isInteger(flight['flightId']) &&
    typeof flight['passengers'] === 'number' &&
    typeof value['reservationId'] === 'string' &&
    typeof value['expiresAtUtc'] === 'string' &&
    typeof value['totalPrice'] === 'number' &&
    assignments.every(
      (assignment: unknown) =>
        isRecord(assignment) &&
        Number.isInteger(assignment['seatId']) &&
        Number.isInteger(assignment['passengerNumber']) &&
        typeof assignment['seatNumber'] === 'string' &&
        typeof assignment['category'] === 'string' &&
        typeof assignment['price'] === 'number',
    )
  );
}
