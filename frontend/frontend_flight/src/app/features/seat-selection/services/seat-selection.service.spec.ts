import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ApiConfigService } from '../../../core/services/api-config.service';
import { SeatSelectionService } from './seat-selection.service';

describe('SeatSelectionService', () => {
  let service: SeatSelectionService;
  let http: HttpTestingController;
  let apiBaseUrl: string;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(SeatSelectionService);
    http = TestBed.inject(HttpTestingController);
    apiBaseUrl = TestBed.inject(ApiConfigService).baseUrl;
  });

  afterEach(() => http.verify());

  it('retrieves the selected flight seat layout', () => {
    service.getSeatLayout(12).subscribe();

    const request = http.expectOne(`${apiBaseUrl}/flights/12/seats`);
    expect(request.request.method).toBe('GET');
    request.flush([]);
  });

  it('posts passenger-specific seat assignments to the reservation API', () => {
    const payload = {
      flightId: 12,
      assignments: [
        { seatId: 30, passengerNumber: 1 },
        { seatId: 31, passengerNumber: 2 },
      ],
    };

    service.createReservation(payload).subscribe();

    const request = http.expectOne(`${apiBaseUrl}/seat-reservations`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(payload);
    request.flush({
      reservationId: '00000000-0000-0000-0000-000000000001',
      flightId: 12,
      expiresAtUtc: '2027-01-15T10:00:00Z',
      totalPrice: 3500,
      assignments: [],
    });
  });
});
