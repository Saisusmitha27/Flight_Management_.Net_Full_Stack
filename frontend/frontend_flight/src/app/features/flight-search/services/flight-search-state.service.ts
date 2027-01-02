import { Injectable } from '@angular/core';
import type { Flight, FlightSearchCriteria } from '../models/flight.interface';

export interface FlightSearchSnapshot {
  criteria: FlightSearchCriteria;
  flights: Flight[] | null;
}

@Injectable({ providedIn: 'root' })
export class FlightSearchStateService {
  private snapshot: FlightSearchSnapshot | null = null;

  rememberCriteria(criteria: FlightSearchCriteria): void {
    this.snapshot = { criteria: { ...criteria }, flights: null };
  }

  rememberFlights(flights: Flight[]): void {
    if (this.snapshot) {
      this.snapshot = { ...this.snapshot, flights: [...flights] };
    }
  }

  getSnapshot(): FlightSearchSnapshot | null {
    return this.snapshot
      ? {
          criteria: { ...this.snapshot.criteria },
          flights: this.snapshot.flights
            ? [...this.snapshot.flights]
            : this.snapshot.flights,
        }
      : null;
  }
}
