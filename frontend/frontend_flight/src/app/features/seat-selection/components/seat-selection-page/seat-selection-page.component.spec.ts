import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap } from '@angular/router';
import { of, throwError } from 'rxjs';
import {
  Seat,
  SeatReservation,
  SeatSelectionHandoff,
} from '../../models/seat-selection.models';
import { SeatSelectionService } from '../../services/seat-selection.service';
import { SeatSelectionPageComponent } from './seat-selection-page.component';

const availableSeats: Seat[] = [
  {
    id: 101,
    flightId: 12,
    seatNumber: '6A',
    rowNumber: 6,
    columnNumber: 1,
    columnLabel: 'A',
    category: 'Economy',
    price: 0,
    status: 'Available',
    passengerNumber: null,
  },
  {
    id: 102,
    flightId: 12,
    seatNumber: '6B',
    rowNumber: 6,
    columnNumber: 2,
    columnLabel: 'B',
    category: 'Economy',
    price: 0,
    status: 'Available',
    passengerNumber: null,
  },
  {
    id: 103,
    flightId: 12,
    seatNumber: '6C',
    rowNumber: 6,
    columnNumber: 3,
    columnLabel: 'C',
    category: 'Economy',
    price: 0,
    status: 'Booked',
    passengerNumber: null,
  },
];

describe('SeatSelectionPageComponent', () => {
  let component: SeatSelectionPageComponent;
  let seatService: {
    getSeatLayout: ReturnType<typeof vi.fn>;
    createReservation: ReturnType<typeof vi.fn>;
    updateReservation: ReturnType<typeof vi.fn>;
    releaseReservation: ReturnType<typeof vi.fn>;
  };
  let router: { navigate: ReturnType<typeof vi.fn> };

  beforeEach(async () => {
    const initialReservation: SeatReservation = {
      reservationId: '00000000-0000-0000-0000-000000000012',
      flightId: 12,
      expiresAtUtc: '2027-01-15T10:00:00Z',
      totalPrice: 0,
      assignments: [
        {
          seatId: 101,
          seatNumber: '6A',
          passengerNumber: 1,
          category: 'Economy',
          price: 0,
        },
      ],
    };
    const updatedReservation: SeatReservation = {
      ...initialReservation,
      assignments: [
        ...initialReservation.assignments,
        {
          seatId: 102,
          seatNumber: '6B',
          passengerNumber: 2,
          category: 'Economy',
          price: 0,
        },
      ],
    };

    seatService = {
      getSeatLayout: vi.fn(() => of(availableSeats)),
      createReservation: vi.fn(() => of(initialReservation)),
      updateReservation: vi.fn(() => of(updatedReservation)),
      releaseReservation: vi.fn(() => of(undefined)),
    };
    router = { navigate: vi.fn().mockResolvedValue(true) };

    await TestBed.configureTestingModule({
      imports: [SeatSelectionPageComponent],
      providers: [
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              paramMap: convertToParamMap({ flightId: '12' }),
              queryParamMap: convertToParamMap({
                flightNumber: 'FT204',
                source: 'Chennai',
                destination: 'Delhi',
                departureTime: '2027-01-15T10:00:00Z',
                arrivalTime: '2027-01-15T12:30:00Z',
                departureDate: '2027-01-15',
                passengers: '2',
                price: '5200',
                availableSeats: '8',
              }),
            },
          },
        },
        { provide: SeatSelectionService, useValue: seatService },
        { provide: Router, useValue: router },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(SeatSelectionPageComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('loads the selected flight layout and passenger count from the route', () => {
    expect(seatService.getSeatLayout).toHaveBeenCalledWith(12);
    expect(component.seats).toEqual(availableSeats);
    expect(component.passengerCount).toBe(2);
    expect(component.flight).toMatchObject({
      flightId: 12,
      flightNumber: 'FT204',
      source: 'Chennai',
      destination: 'Delhi',
      departureDate: '2027-01-15',
      passengers: 2,
      price: 5200,
      availableSeats: 8,
    });
  });

  it('returns to flight search with the previous criteria', async () => {
    await component.backToFlights();

    expect(router.navigate).toHaveBeenCalledWith(
      ['/flights'],
      {
        queryParams: {
          source: 'Chennai',
          destination: 'Delhi',
          departureDate: '2027-01-15',
          passengers: 2,
        },
      },
    );
  });

  it('does not allow a booked seat to be selected', () => {
    component.toggleSeat(availableSeats[2]);

    expect(component.assignments).toEqual([]);
    expect(seatService.createReservation).not.toHaveBeenCalled();
  });

  it('displays backend errors and clears the loading state', () => {
    seatService.getSeatLayout.mockReturnValueOnce(
      throwError(() => ({
        error: { detail: 'Seat layout service is unavailable.' },
      })),
    );

    component.loadSeats();

    expect(component.errorMessage).toBe('Seat layout service is unavailable.');
    expect(component.loading).toBe(false);
  });

  it('reserves different seats for multiple passengers', () => {
    component.toggleSeat(availableSeats[0]);
    component.selectPassenger(2);
    component.toggleSeat(availableSeats[1]);

    expect(seatService.createReservation).toHaveBeenCalledWith({
      flightId: 12,
      assignments: [{ seatId: 101, passengerNumber: 1 }],
    });
    expect(seatService.updateReservation).toHaveBeenCalledWith(
      '00000000-0000-0000-0000-000000000012',
      {
        assignments: [
          { seatId: 101, passengerNumber: 1 },
          { seatId: 102, passengerNumber: 2 },
        ],
      },
    );
    expect(component.assignments.map((item) => item.seatNumber)).toEqual([
      '6A',
      '6B',
    ]);
    expect(component.canContinue).toBe(true);
  });

  it('hands off the selected flight, passengers, reservation, and seat IDs to booking', async () => {
    component.toggleSeat(availableSeats[0]);
    component.selectPassenger(2);
    component.toggleSeat(availableSeats[1]);

    const handoffs: SeatSelectionHandoff[] = [];
    component.continueToBooking.subscribe((handoff) => handoffs.push(handoff));

    await component.continueToNextStep();

    expect(handoffs).toHaveLength(1);
    expect(handoffs[0].flight).toMatchObject({
      flightId: 12,
      passengers: 2,
    });
    expect(handoffs[0].reservationId).toBe(
      '00000000-0000-0000-0000-000000000012',
    );
    expect(handoffs[0].assignments.map(({ seatId, passengerNumber }) => [
      seatId,
      passengerNumber,
    ])).toEqual([
      [101, 1],
      [102, 2],
    ]);
    expect(router.navigate).toHaveBeenCalledWith(
      ['/booking', 12],
      { state: { seatSelectionHandoff: handoffs[0] } },
    );
  });
});
