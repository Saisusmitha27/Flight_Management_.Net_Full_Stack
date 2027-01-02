import { HttpErrorResponse } from '@angular/common/http';
import { ActivatedRoute, Router, convertToParamMap } from '@angular/router';
import { TestBed } from '@angular/core/testing';
import { of, Subject, throwError } from 'rxjs';
import { Flight, FlightRoute } from '../../models/flight.interface';
import { FlightService } from '../../services/flight.service';
import { FlightSearchStateService } from '../../services/flight-search-state.service';
import { FlightSearchPageComponent } from './flight-search-page.component';

const flight: Flight = {
  flightId: 42,
  flightNumber: 'FT204',
  source: 'Chennai',
  destination: 'Delhi',
  departureTime: '2027-01-15T10:00:00Z',
  arrivalTime: '2027-01-15T12:30:00Z',
  price: 5200,
  availableSeats: 8,
};

describe('FlightSearchPageComponent', () => {
  let component: FlightSearchPageComponent;
  let flightService: {
    getRoutes: ReturnType<typeof vi.fn>;
    searchFlights: ReturnType<typeof vi.fn>;
  };
  let router: { navigate: ReturnType<typeof vi.fn> };
  let searchState: FlightSearchStateService;
  const routes: FlightRoute[] = [
    { source: 'Chennai', destination: 'Delhi' },
    { source: 'Chennai', destination: 'Bangalore' },
  ];

  beforeEach(async () => {
    flightService = {
      getRoutes: vi.fn(() => of(routes)),
      searchFlights: vi.fn(),
    };
    router = { navigate: vi.fn().mockResolvedValue(true) };

    await TestBed.configureTestingModule({
      imports: [FlightSearchPageComponent],
      providers: [
        { provide: FlightService, useValue: flightService },
        { provide: Router, useValue: router },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { queryParamMap: convertToParamMap({}) } },
        },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(FlightSearchPageComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
    searchState = TestBed.inject(FlightSearchStateService);
  });

  it('passes search criteria to FlightService and stores returned flights', () => {
    flightService.searchFlights.mockReturnValue(of([flight]));

    component.onSearch({
      source: 'Chennai',
      destination: 'Delhi',
      departureDate: '2027-01-15',
      passengers: 2,
    });

    expect(flightService.searchFlights).toHaveBeenCalledWith(
      'Chennai',
      'Delhi',
      '2027-01-15',
      2,
    );
    expect(component.flights).toEqual([flight]);
    expect(component.loading).toBe(false);
    expect(component.hasSearched).toBe(true);
    expect(component.passengerCount).toBe(2);
    expect(searchState.getSnapshot()).toEqual({
      criteria: {
        source: 'Chennai',
        destination: 'Delhi',
        departureDate: '2027-01-15',
        passengers: 2,
      },
      flights: [flight],
    });
  });

  it('sets loading while the request is pending and stores empty results', () => {
    const response = new Subject<Flight[]>();
    flightService.searchFlights.mockReturnValue(response);

    component.onSearch({
      source: 'Chennai',
      destination: 'Delhi',
      departureDate: '2027-01-15',
      passengers: 2,
    });

    expect(component.loading).toBe(true);
    response.next([]);
    response.complete();
    expect(component.flights).toEqual([]);
    expect(component.loading).toBe(false);
  });

  it('sets a clear message when the API request fails', () => {
    flightService.searchFlights.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 503 })),
    );

    component.onSearch({
      source: 'Chennai',
      destination: 'Delhi',
      departureDate: '2027-01-15',
      passengers: 2,
    });

    expect(component.errorMessage).toBe('Flight search failed with HTTP 503.');
    expect(component.loading).toBe(false);
  });

  it('navigates to seat selection with the selected flight and passenger count', async () => {
    flightService.searchFlights.mockReturnValue(of([flight]));
    component.onSearch({
      source: 'Chennai',
      destination: 'Delhi',
      departureDate: '2027-01-15',
      passengers: 2,
    });

    await component.onFlightSelected(42);

    expect(component.selectedFlightId).toBe(42);
    expect(router.navigate).toHaveBeenCalledWith(
      ['/seat-selection', 42],
      {
        queryParams: {
          flightNumber: 'FT204',
          source: 'Chennai',
          destination: 'Delhi',
          departureTime: '2027-01-15T10:00:00Z',
          arrivalTime: '2027-01-15T12:30:00Z',
          departureDate: '2027-01-15',
          passengers: 2,
          price: 5200,
          availableSeats: 8,
        },
      },
    );
  });

  it('restores the previous criteria and results without searching again', () => {
    const criteria = {
      source: 'Chennai',
      destination: 'Delhi',
      departureDate: '2027-01-15',
      passengers: 2,
    };
    searchState.rememberCriteria(criteria);
    searchState.rememberFlights([flight]);

    component.ngOnInit();

    expect(component.searchCriteria).toEqual(criteria);
    expect(component.flights).toEqual([flight]);
    expect(component.hasSearched).toBe(true);
    expect(flightService.searchFlights).not.toHaveBeenCalled();
  });
});
