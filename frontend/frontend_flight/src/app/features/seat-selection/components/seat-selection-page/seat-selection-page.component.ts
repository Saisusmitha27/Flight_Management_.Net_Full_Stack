import { CommonModule } from '@angular/common';
import {
  ChangeDetectorRef,
  Component,
  EventEmitter,
  Input,
  OnInit,
  Output,
  inject,
} from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { finalize, map, Observable } from 'rxjs';
import {
  Seat,
  SeatAssignment,
  SeatAssignmentRequest,
  SeatReservation,
  SeatSelectionHandoff,
  SelectedFlightContext,
  isSeatSelectionHandoff,
} from '../../models/seat-selection.models';
import { SeatSelectionService } from '../../services/seat-selection.service';

@Component({
  selector: 'app-seat-selection-page',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './seat-selection-page.component.html',
  styleUrl: './seat-selection-page.component.css',
})
export class SeatSelectionPageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly seatService = inject(SeatSelectionService);
  private readonly changeDetector = inject(ChangeDetectorRef);

  @Input() selectedFlight: SelectedFlightContext | null = null;
  @Output() readonly continueToBooking =
    new EventEmitter<SeatSelectionHandoff>();

  flight: SelectedFlightContext | null = null;
  seats: Seat[] = [];
  assignments: SeatAssignment[] = [];
  passengerCount = 0;
  activePassenger = 1;
  reservationId: string | null = null;
  reservationExpiresAt: string | null = null;
  loading = false;
  saving = false;
  errorMessage: string | null = null;
  handoffReady = false;

  ngOnInit(): void {
    const restoredHandoff = isSeatSelectionHandoff(
      history.state?.['seatSelectionHandoff'],
    )
      ? history.state['seatSelectionHandoff']
      : null;
    this.flight =
      this.selectedFlight ?? restoredHandoff?.flight ?? this.readFlightFromRoute();
    if (!this.flight || !Number.isInteger(this.flight.flightId) || this.flight.flightId < 1) {
      this.errorMessage = 'Select a valid flight before choosing seats.';
      return;
    }

    const passengerCount = this.normalizePassengerCount(this.flight.passengers);
    if (passengerCount === null) {
      this.errorMessage =
        'Passenger count is missing or invalid. Return to flight search and try again.';
      return;
    }

    this.passengerCount = passengerCount;
    if (restoredHandoff?.flight.flightId === this.flight.flightId) {
      this.reservationId = restoredHandoff.reservationId;
      this.reservationExpiresAt = restoredHandoff.expiresAtUtc;
      this.assignments = [...restoredHandoff.assignments];
    }
    this.loadSeats();
  }

  get seatRows(): Seat[][] {
    const rows = new Map<number, Seat[]>();
    for (const seat of this.seats) {
      const row = rows.get(seat.rowNumber) ?? [];
      row.push(seat);
      rows.set(seat.rowNumber, row);
    }

    return [...rows.values()].map((row) =>
      row.sort((left, right) => left.columnNumber - right.columnNumber),
    );
  }

  get passengerNumbers(): number[] {
    return Array.from({ length: this.passengerCount }, (_, index) => index + 1);
  }

  get totalPrice(): number {
    return this.assignments.reduce((total, assignment) => total + assignment.price, 0);
  }

  get canContinue(): boolean {
    return (
      !this.saving &&
      !!this.reservationId &&
      !!this.reservationExpiresAt &&
      Date.parse(this.reservationExpiresAt) > Date.now() &&
      this.assignments.length === this.passengerCount &&
      this.assignments.length > 0
    );
  }

  loadSeats(preserveCurrentError = false): void {
    if (!this.flight) {
      return;
    }

    this.loading = true;
    if (!preserveCurrentError) {
      this.errorMessage = null;
    }
    this.seatService
      .getSeatLayout(this.flight.flightId)
      .pipe(
        finalize(() => {
          this.loading = false;
          this.changeDetector.markForCheck();
        }),
      )
      .subscribe({
        next: (seats) => {
          this.seats = seats;
          this.changeDetector.markForCheck();
        },
        error: (error: unknown) => {
          this.errorMessage = this.getApiError(error, 'Unable to load seats.');
          this.changeDetector.markForCheck();
        },
      });
  }

  selectPassenger(passengerNumber: number): void {
    if (passengerNumber >= 1 && passengerNumber <= this.passengerCount) {
      this.activePassenger = passengerNumber;
      this.handoffReady = false;
    }
  }

  isSelected(seatId: number): boolean {
    return this.assignments.some((assignment) => assignment.seatId === seatId);
  }

  assignmentForPassenger(passengerNumber: number): SeatAssignment | undefined {
    return this.assignments.find(
      (assignment) => assignment.passengerNumber === passengerNumber,
    );
  }

  toggleSeat(seat: Seat): void {
    if (this.loading || this.saving) {
      return;
    }

    const previousAssignments = [...this.assignments];
    const selected = this.assignments.find(
      (assignment) => assignment.seatId === seat.id,
    );
    if (selected) {
      this.assignments = this.assignments.filter(
        (assignment) => assignment.seatId !== seat.id,
      );
    } else {
      if (seat.status !== 'Available') {
        return;
      }

      const existingAssignment = this.assignmentForPassenger(this.activePassenger);
      const assignment: SeatAssignment = {
        seatId: seat.id,
        seatNumber: seat.seatNumber,
        passengerNumber: this.activePassenger,
        category: seat.category,
        price: seat.price,
      };
      this.assignments = [
        ...this.assignments.filter(
          (item) =>
            item.seatId !== existingAssignment?.seatId &&
            item.passengerNumber !== this.activePassenger,
        ),
        assignment,
      ];
    }

    this.handoffReady = false;
    this.persistSelection(previousAssignments);
  }

  async continueToNextStep(): Promise<void> {
    if (!this.canContinue || !this.flight || !this.reservationId || !this.reservationExpiresAt) {
      return;
    }

    const handoff: SeatSelectionHandoff = {
      flight: this.flight,
      reservationId: this.reservationId,
      expiresAtUtc: this.reservationExpiresAt,
      totalPrice: this.totalPrice,
      assignments: [...this.assignments],
    };
    this.continueToBooking.emit(handoff);

    try {
      const navigated = await this.router.navigate(
        ['/booking', this.flight.flightId],
        { state: { seatSelectionHandoff: handoff } },
      );
      if (!navigated) {
        this.errorMessage = 'Could not open booking review. Please try again.';
        return;
      }

      this.handoffReady = true;
    } catch {
      this.errorMessage = 'Could not open booking review. Please try again.';
    } finally {
      this.changeDetector.markForCheck();
    }
  }

  async backToFlights(): Promise<void> {
    try {
      const navigated = await this.router.navigate(['/flights'], {
        queryParams: this.flight
          ? {
              source: this.flight.source,
              destination: this.flight.destination,
              departureDate: this.flight.departureDate,
              passengers: this.flight.passengers,
            }
          : {},
      });

      if (navigated) {
        return;
      }

      this.errorMessage = 'Could not return to flight search. Please try again.';
      this.changeDetector.markForCheck();
    } catch {
      this.errorMessage = 'Could not return to flight search. Please try again.';
      this.changeDetector.markForCheck();
    }
  }

  categoryLabel(category: Seat['category']): string {
    return category === 'PremiumEconomy'
      ? 'Premium Economy'
      : category;
  }

  trackBySeatId(_index: number, seat: Seat): number {
    return seat.id;
  }

  private persistSelection(previousAssignments: SeatAssignment[]): void {
    if (!this.flight) {
      return;
    }

    const requestAssignments: SeatAssignmentRequest[] = this.assignments.map(
      ({ seatId, passengerNumber }) => ({ seatId, passengerNumber }),
    );
    if (requestAssignments.length === 0 && !this.reservationId) {
      return;
    }

    let request: Observable<SeatReservation | null>;
    if (requestAssignments.length === 0 && this.reservationId) {
      request = this.seatService
        .releaseReservation(this.reservationId)
        .pipe(map(() => null));
    } else if (this.reservationId) {
      request = this.seatService.updateReservation(this.reservationId, {
        assignments: requestAssignments,
      });
    } else {
      request = this.seatService.createReservation({
        flightId: this.flight.flightId,
        assignments: requestAssignments,
      });
    }

    this.saving = true;
    this.errorMessage = null;
    request
      .pipe(
        finalize(() => {
          this.saving = false;
          this.changeDetector.markForCheck();
        }),
      )
      .subscribe({
        next: (reservation) => {
          this.reservationId = reservation?.reservationId ?? null;
          this.reservationExpiresAt = reservation?.expiresAtUtc ?? null;
          if (reservation) {
            this.assignments = reservation.assignments;
          }
          this.loadSeats(true);
          this.changeDetector.markForCheck();
        },
        error: (error: unknown) => {
          this.assignments = previousAssignments;
          this.errorMessage = this.getApiError(
            error,
            'Unable to reserve the selected seat. Refresh and try another seat.',
          );
          this.loadSeats(true);
          this.changeDetector.markForCheck();
        },
      });
  }

  private readFlightFromRoute(): SelectedFlightContext | null {
    const flightId = Number(this.route.snapshot.paramMap.get('flightId'));
    if (!Number.isInteger(flightId) || flightId < 1) {
      return null;
    }

    const query = this.route.snapshot.queryParamMap;
    return {
      flightId,
      flightNumber: query.get('flightNumber') ?? undefined,
      source: query.get('source') ?? undefined,
      destination: query.get('destination') ?? undefined,
      departureTime: query.get('departureTime') ?? undefined,
      arrivalTime: query.get('arrivalTime') ?? undefined,
      departureDate: query.get('departureDate') ?? undefined,
      passengers: query.has('passengers')
        ? Number(query.get('passengers'))
        : undefined,
      price: query.has('price') ? Number(query.get('price')) : undefined,
      availableSeats: query.has('availableSeats')
        ? Number(query.get('availableSeats'))
        : undefined,
    };
  }

  private normalizePassengerCount(value: number | undefined): number | null {
    return value !== undefined &&
      Number.isInteger(value) &&
      value >= 1 &&
      value <= 9
      ? value
      : null;
  }

  private getApiError(error: unknown, fallback: string): string {
    if (
      typeof error === 'object' &&
      error !== null &&
      'error' in error &&
      typeof error.error === 'object' &&
      error.error !== null &&
      'detail' in error.error &&
      typeof error.error.detail === 'string'
    ) {
      return error.error.detail;
    }

    return fallback;
  }
}
