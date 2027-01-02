import { TestBed } from '@angular/core/testing';
import { Flight } from '../../models/flight.interface';
import { FlightResultsComponent } from './flight-results.component';

const flight: Flight = {
  flightId: 42,
  flightNumber: 'FT204',
  source: 'Chennai',
  destination: 'Delhi',
  departureTime: '2027-01-15T23:30:00Z',
  arrivalTime: '2027-01-16T01:00:00Z',
  price: 5200,
  availableSeats: 8,
};

describe('FlightResultsComponent', () => {
  let component: FlightResultsComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FlightResultsComponent],
    }).compileComponents();

    const fixture = TestBed.createComponent(FlightResultsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('calculates durations across midnight', () => {
    expect(component.getFlightDuration(flight)).toBe('1h 30m');
  });

  it('emits the selected flight id', () => {
    const emit = vi.spyOn(component.flightSelected, 'emit');

    component.selectFlight(flight.flightId);

    expect(emit).toHaveBeenCalledWith(42);
  });

  it('shows loading, error, and empty results states', () => {
    const fixture = TestBed.createComponent(FlightResultsComponent);

    fixture.componentRef.setInput('loading', true);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Searching flights');

    fixture.componentRef.setInput('loading', false);
    fixture.componentRef.setInput('error', 'Could not reach the API.');
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Could not reach the API.');

    fixture.componentRef.setInput('error', null);
    fixture.componentRef.setInput('flights', []);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('No flights found');
  });
});
