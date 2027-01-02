import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ApiConfigService } from '../../../core/services/api-config.service';
import { FlightService } from './flight.service';

describe('FlightService', () => {
  let service: FlightService;
  let http: HttpTestingController;
  let apiBaseUrl: string;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(FlightService);
    http = TestBed.inject(HttpTestingController);
    apiBaseUrl = TestBed.inject(ApiConfigService).baseUrl;
  });

  afterEach(() => http.verify());

  it('loads flight routes from the backend locations endpoint', () => {
    const routes = [
      { source: 'Chennai', destination: 'Bangalore' },
      { source: 'Delhi', destination: 'Chennai' },
    ];
    let response: typeof routes | undefined;

    service.getRoutes().subscribe((result) => (response = result));

    const request = http.expectOne(`${apiBaseUrl}/Flights/locations`);
    expect(request.request.method).toBe('GET');
    request.flush(routes);

    expect(response).toEqual(routes);
  });

  it('returns all flight search results with the existing query parameters', () => {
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
      {
        flightId: 2,
        flightNumber: 'FT1002',
        source: 'Chennai',
        destination: 'Bangalore',
        departureTime: '2027-01-15T11:00:00',
        arrivalTime: '2027-01-15T12:15:00',
        price: 5500,
        availableSeats: 80,
      },
    ];
    let response: typeof flights | undefined;

    service
      .searchFlights('Chennai', 'Bangalore', '2027-01-15', 2)
      .subscribe((result) => (response = result));

    const request = http.expectOne(
      `${apiBaseUrl}/Flights/search?Source=Chennai&Destination=Bangalore&DepartureDate=2027-01-15&Passengers=2`,
    );
    expect(request.request.method).toBe('GET');
    request.flush(flights);

    expect(response).toEqual(flights);
  });
});
