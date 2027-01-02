import { TestBed } from '@angular/core/testing';
import { FlightSearchStateService } from './flight-search-state.service';

describe('FlightSearchStateService', () => {
  let service: FlightSearchStateService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(FlightSearchStateService);
  });

  it('preserves the last criteria and all returned flights', () => {
    const criteria = {
      source: 'Chennai',
      destination: 'Bangalore',
      departureDate: '2027-01-15',
      passengers: 2,
    };
    const flights = [
      {
        flightId: 1,
        flightNumber: 'FT1001',
        source: 'Chennai',
        destination: 'Bangalore',
        departureTime: '2027-01-15T09:00:00',
        arrivalTime: '2027-01-15T10:15:00',
        price: 5000,
        availableSeats: 100,
      },
    ];

    service.rememberCriteria(criteria);
    service.rememberFlights(flights);

    expect(service.getSnapshot()).toEqual({ criteria, flights });
  });
});
