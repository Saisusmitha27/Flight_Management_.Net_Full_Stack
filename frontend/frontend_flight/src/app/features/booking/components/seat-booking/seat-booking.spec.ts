import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap } from '@angular/router';
import type { SeatSelectionHandoff } from '../../../seat-selection/models/seat-selection.models';
import { SeatBookingComponent } from './seat-booking';

const handoff: SeatSelectionHandoff = {
  flight: {
    flightId: 12,
    flightNumber: 'FT204',
    source: 'Chennai',
    destination: 'Delhi',
    passengers: 1,
  },
  reservationId: '00000000-0000-0000-0000-000000000012',
  expiresAtUtc: '2099-01-15T10:00:00Z',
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

describe('SeatBookingComponent', () => {
  let router: {
    getCurrentNavigation: ReturnType<typeof vi.fn>;
    navigate: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    router = {
      getCurrentNavigation: vi.fn(() => ({
        extras: { state: { seatSelectionHandoff: handoff } },
      })),
      navigate: vi.fn().mockResolvedValue(true),
    };

    await TestBed.configureTestingModule({
      imports: [SeatBookingComponent],
      providers: [
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              paramMap: convertToParamMap({ flightId: '12' }),
            },
          },
        },
        { provide: Router, useValue: router },
      ],
    }).compileComponents();
  });

  it('renders the seat reservation details without claiming booking or payment', () => {
    const fixture = TestBed.createComponent(SeatBookingComponent);
    fixture.detectChanges();

    expect(fixture.componentInstance.handoff).toEqual(handoff);
    expect(fixture.componentInstance.errorMessage).toBe('');
    expect(fixture.nativeElement.textContent).toContain(
      'Booking creation and payment are not submitted here.',
    );
  });

  it('requires a matching seat handoff before showing booking review', () => {
    router.getCurrentNavigation.mockReturnValueOnce({
      extras: { state: {} },
    });
    const fixture = TestBed.createComponent(SeatBookingComponent);
    fixture.detectChanges();

    expect(fixture.componentInstance.errorMessage).toContain(
      'seat reservation details are missing',
    );
  });
});
