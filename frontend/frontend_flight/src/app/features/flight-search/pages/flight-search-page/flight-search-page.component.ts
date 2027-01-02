import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectorRef, Component, inject, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { finalize } from 'rxjs';
import { FlightResultsComponent } from '../../components/flight-results/flight-results.component';
import { FlightSearchFormComponent } from '../../components/flight-search-form/flight-search-form.component';
import {
  Flight,
  FlightRoute,
  FlightSearchCriteria,
} from '../../models/flight.interface';
import { FlightService } from '../../services/flight.service';
import { FlightSearchStateService } from '../../services/flight-search-state.service';

@Component({
  selector: 'app-flight-search-page',
  standalone: true,
  imports: [FlightSearchFormComponent, FlightResultsComponent],
  templateUrl: './flight-search-page.component.html',
  styleUrl: './flight-search-page.component.css',
})
export class FlightSearchPageComponent implements OnInit {
  private readonly flightService = inject(FlightService);
  private readonly searchState = inject(FlightSearchStateService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly changeDetector = inject(ChangeDetectorRef);

  flights: Flight[] = [];
  routes: FlightRoute[] = [];
  searchCriteria: FlightSearchCriteria | null = null;
  loading = false;
  locationsLoading = false;
  locationsError: string | null = null;
  errorMessage: string | null = null;
  hasSearched = false;
  selectedFlightId: number | null = null;
  passengerCount: number | null = null;

  ngOnInit(): void {
    this.loadLocations();
    this.restoreSearch();
  }

  onSearch(criteria: FlightSearchCriteria): void {
    this.searchCriteria = { ...criteria };
    this.passengerCount = criteria.passengers;
    this.searchState.rememberCriteria(criteria);
    this.loading = true;
    this.errorMessage = null;
    this.flights = [];
    this.hasSearched = true;
    this.selectedFlightId = null;
    this.changeDetector.markForCheck();

    this.flightService
      .searchFlights(
        criteria.source,
        criteria.destination,
        criteria.departureDate,
        criteria.passengers,
      )
      .pipe(
        finalize(() => {
          this.loading = false;
          this.changeDetector.markForCheck();
        }),
      )
      .subscribe({
        next: (flights) => {
          this.flights = flights;
          this.searchState.rememberFlights(flights);
          this.changeDetector.markForCheck();
        },
        error: (error: unknown) => {
          this.errorMessage = this.getErrorMessage(error);
          this.changeDetector.markForCheck();
        },
      });
  }

  async onFlightSelected(flightId: number): Promise<void> {
    const flight = this.flights.find((result) => result.flightId === flightId);
    if (!flight || !this.searchCriteria || this.passengerCount === null) {
      this.errorMessage = 'Search for flights again before selecting seats.';
      this.changeDetector.markForCheck();
      return;
    }

    this.selectedFlightId = flightId;

    try {
      const navigated = await this.router.navigate(
        ['/seat-selection', flight.flightId],
        {
          queryParams: {
            flightNumber: flight.flightNumber,
            source: flight.source,
            destination: flight.destination,
            departureTime: flight.departureTime,
            arrivalTime: flight.arrivalTime,
            departureDate: this.searchCriteria.departureDate,
            passengers: this.passengerCount,
            price: flight.price,
            availableSeats: flight.availableSeats,
          },
        },
      );

      if (!navigated) {
        this.errorMessage = 'Could not open seat selection. Please try again.';
        this.changeDetector.markForCheck();
      }
    } catch {
      this.errorMessage = 'Could not open seat selection. Please try again.';
      this.changeDetector.markForCheck();
    }
  }

  private loadLocations(): void {
    this.locationsLoading = true;
    this.locationsError = null;

    this.flightService
      .getRoutes()
      .pipe(
        finalize(() => {
          this.locationsLoading = false;
          this.changeDetector.markForCheck();
        }),
      )
      .subscribe({
        next: (routes) => {
          this.routes = routes;
          this.changeDetector.markForCheck();
        },
        error: (error: unknown) => {
          this.locationsError =
            error instanceof HttpErrorResponse
              ? `Flight locations could not be loaded (HTTP ${error.status}).`
              : 'Flight locations could not be loaded.';
          this.changeDetector.markForCheck();
        },
      });
  }

  private restoreSearch(): void {
    const urlCriteria = this.readSearchCriteriaFromUrl();
    const saved = this.searchState.getSnapshot();

    if (urlCriteria && (!saved || !this.sameCriteria(urlCriteria, saved.criteria))) {
      this.onSearch(urlCriteria);
      return;
    }

    if (saved) {
      this.searchCriteria = saved.criteria;
      this.passengerCount = saved.criteria.passengers;
      if (saved.flights !== null) {
        this.flights = saved.flights;
        this.hasSearched = true;
        this.changeDetector.markForCheck();
        return;
      }

      this.onSearch(saved.criteria);
      return;
    }

    if (urlCriteria) {
      this.onSearch(urlCriteria);
    }
  }

  private readSearchCriteriaFromUrl(): FlightSearchCriteria | null {
    const query = this.route.snapshot.queryParamMap;
    const source = query.get('source')?.trim() ?? '';
    const destination = query.get('destination')?.trim() ?? '';
    const departureDate = query.get('departureDate') ?? '';
    const passengers = Number(query.get('passengers'));

    if (
      !source ||
      !destination ||
      !/^\d{4}-\d{2}-\d{2}$/.test(departureDate) ||
      !Number.isInteger(passengers) ||
      passengers < 1 ||
      passengers > 9
    ) {
      return null;
    }

    return { source, destination, departureDate, passengers };
  }

  private sameCriteria(
    left: FlightSearchCriteria,
    right: FlightSearchCriteria,
  ): boolean {
    return (
      left.source === right.source &&
      left.destination === right.destination &&
      left.departureDate === right.departureDate &&
      left.passengers === right.passengers
    );
  }

  private getErrorMessage(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      return error.status === 0
        ? 'Unable to connect to the flight service. Please try again.'
        : `Flight search failed with HTTP ${error.status}.`;
    }

    return 'An unexpected error occurred while searching flights.';
  }
}
