import { TestBed } from '@angular/core/testing';
import { FlightRoute } from '../../models/flight.interface';
import { FlightSearchFormComponent } from './flight-search-form.component';

function getFutureDate(): string {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

describe('FlightSearchFormComponent', () => {
  let component: FlightSearchFormComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FlightSearchFormComponent],
    }).compileComponents();

    const fixture = TestBed.createComponent(FlightSearchFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('requires source, destination, and departure date', () => {
    expect(component.searchForm.controls.source.hasError('required')).toBe(true);
    expect(component.searchForm.controls.destination.hasError('required')).toBe(true);
    expect(component.searchForm.controls.departureDate.hasError('required')).toBe(true);
  });

  it('rejects whitespace-only city names', () => {
    component.searchForm.controls.source.setValue('   ');
    component.searchForm.controls.destination.setValue('Delhi');

    expect(component.searchForm.controls.source.hasError('required')).toBe(true);
    expect(component.searchForm.invalid).toBe(true);
  });

  it('rejects matching cities regardless of letter case', () => {
    component.searchForm.setValue({
      source: 'Chennai',
      destination: ' chennai ',
      departureDate: getFutureDate(),
      passengers: 2,
    });

    expect(component.searchForm.hasError('sameCity')).toBe(true);
  });

  it('filters destinations by the selected boarding location', () => {
    component.routes = [
      { source: 'Chennai', destination: 'Bangalore' },
      { source: 'Chennai', destination: 'Delhi' },
      { source: 'Delhi', destination: 'Chennai' },
    ] satisfies FlightRoute[];
    component.searchForm.controls.source.setValue('Chennai');
    component.searchForm.controls.destination.setValue('Delhi');

    expect(component.destinationLocations).toEqual(['Bangalore', 'Delhi']);

    component.searchForm.controls.source.setValue('Delhi');
    component.onSourceChanged();

    expect(component.destinationLocations).toEqual(['Chennai']);
    expect(component.searchForm.controls.destination.value).toBe('');
  });

  it('rejects past dates and passenger counts outside the allowed integer range', () => {
    component.searchForm.controls.departureDate.setValue('2000-01-01');
    expect(component.searchForm.controls.departureDate.hasError('pastDate')).toBe(true);

    component.searchForm.controls.departureDate.setValue(getFutureDate());
    component.searchForm.controls.passengers.setValue(1.5);
    expect(component.searchForm.controls.passengers.hasError('integer')).toBe(true);

    component.searchForm.controls.passengers.setValue(10);
    expect(component.searchForm.controls.passengers.hasError('max')).toBe(true);
  });

  it('allows today as the earliest departure date', () => {
    const now = new Date();
    const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

    expect(component.minDepartureDate).toBe(today);
    component.searchForm.controls.departureDate.setValue(today);
    expect(component.searchForm.controls.departureDate.hasError('pastDate')).toBe(false);
  });

  it('emits normalized search criteria when the form is valid', () => {
    const emit = vi.spyOn(component.search, 'emit');
    const departureDate = getFutureDate();
    component.searchForm.setValue({
      source: ' Chennai ',
      destination: ' Delhi ',
      departureDate,
      passengers: 2,
    });

    component.onSubmit();

    expect(emit).toHaveBeenCalledWith({
      source: 'Chennai',
      destination: 'Delhi',
      departureDate,
      passengers: 2,
    });
  });
});
