import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiConfigService } from '../../../core/services/api-config.service';
import {
  Seat,
  SeatReservation,
  SeatReservationRequest,
  UpdateSeatSelectionRequest,
} from '../models/seat-selection.models';

@Injectable({ providedIn: 'root' })
export class SeatSelectionService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = inject(ApiConfigService).baseUrl;

  getSeatLayout(flightId: number): Observable<Seat[]> {
    return this.http.get<Seat[]>(`${this.apiUrl}/flights/${flightId}/seats`);
  }

  createReservation(request: SeatReservationRequest): Observable<SeatReservation> {
    return this.http.post<SeatReservation>(
      `${this.apiUrl}/seat-reservations`,
      request,
    );
  }

  updateReservation(
    reservationId: string,
    request: UpdateSeatSelectionRequest,
  ): Observable<SeatReservation> {
    return this.http.put<SeatReservation>(
      `${this.apiUrl}/seat-reservations/${reservationId}/assignments`,
      request,
    );
  }

  releaseReservation(reservationId: string): Observable<void> {
    return this.http.delete<void>(
      `${this.apiUrl}/seat-reservations/${reservationId}`,
    );
  }
}
