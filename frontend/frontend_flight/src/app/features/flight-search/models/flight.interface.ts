export interface Flight {
  flightId: number;
  flightNumber: string;
  source: string;
  destination: string;
  departureTime: string;
  arrivalTime: string;
  price: number;
  availableSeats: number;
}

export interface FlightRoute {
  source: string;
  destination: string;
}

export interface FlightSearchCriteria {
  source: string;
  destination: string;
  departureDate: string;
  passengers: number;
}
