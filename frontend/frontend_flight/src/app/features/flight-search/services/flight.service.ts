import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { catchError, Observable, shareReplay, throwError } from 'rxjs';
import { ApiConfigService } from '../../../core/services/api-config.service';
import type { Flight, FlightRoute } from '../models/flight.interface';

@Injectable({
  providedIn: 'root',
})
export class FlightService {
  private readonly http = inject(HttpClient);
  private readonly apiConfig = inject(ApiConfigService);
  private readonly searchUrl = `${this.apiConfig.baseUrl}/Flights/search`;
  private routesRequest: Observable<FlightRoute[]> | null = null;

  getRoutes(): Observable<FlightRoute[]> {
    this.routesRequest ??= this.http
      .get<FlightRoute[]>(`${this.apiConfig.baseUrl}/Flights/locations`)
      .pipe(shareReplay({ bufferSize: 1, refCount: false }));

    return this.routesRequest;
  }

  searchFlights(
    source: string,
    destination: string,
    departureDate: string,
    passengers: number,
  ): Observable<Flight[]> {
    const params = new HttpParams()
      .set('Source', source)
      .set('Destination', destination)
      .set('DepartureDate', departureDate)
      .set('Passengers', passengers);

    return this.http.get<Flight[]>(this.searchUrl, { params }).pipe(
      catchError((error) => throwError(() => error)),
    );
  }
}
