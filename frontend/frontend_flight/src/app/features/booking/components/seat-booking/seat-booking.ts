import { CommonModule, CurrencyPipe, DatePipe } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import type { SeatSelectionHandoff } from '../../../seat-selection/models/seat-selection.models';
import { isSeatSelectionHandoff } from '../../../seat-selection/models/seat-selection.models';

@Component({
  selector: 'app-seat-booking',
  standalone: true,
  imports: [CommonModule, CurrencyPipe, DatePipe, RouterLink],
  templateUrl: './seat-booking.html',
  styleUrl: './seat-booking.css',
})
export class SeatBookingComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  flightId = 0;
  handoff: SeatSelectionHandoff | null = null;
  errorMessage = '';

  ngOnInit(): void {
    this.flightId = Number(this.route.snapshot.paramMap.get('flightId'));
    const navigationState = this.router.getCurrentNavigation()?.extras.state;
    const stateHandoff = navigationState?.['seatSelectionHandoff']
      ?? history.state?.['seatSelectionHandoff'];
    this.handoff = isSeatSelectionHandoff(stateHandoff) ? stateHandoff : null;

    if (!Number.isInteger(this.flightId) || this.flightId < 1) {
      this.errorMessage = 'A valid flight is required to review a booking.';
      return;
    }

    if (!this.handoff || this.handoff.flight.flightId !== this.flightId) {
      this.errorMessage =
        'The seat reservation details are missing. Return to flight search and choose seats again.';
      return;
    }

    const expiresAt = Date.parse(this.handoff.expiresAtUtc);
    if (
      this.handoff.assignments.length !== this.handoff.flight.passengers ||
      !Number.isFinite(expiresAt) ||
      expiresAt <= Date.now()
    ) {
      this.errorMessage =
        'The seat selection is incomplete or expired. Return to seat selection and try again.';
    }
  }

  get canReturnToSeats(): boolean {
    return this.handoff !== null;
  }

  async returnToSeats(): Promise<void> {
    if (!this.handoff) {
      await this.router.navigate(['/flights']);
      return;
    }

    const flight = this.handoff.flight;
    await this.router.navigate(['/seat-selection', this.flightId], {
      queryParams: {
        flightNumber: flight.flightNumber,
        source: flight.source,
        destination: flight.destination,
        departureTime: flight.departureTime,
        arrivalTime: flight.arrivalTime,
        departureDate: flight.departureDate,
        passengers: flight.passengers,
        price: flight.price,
        availableSeats: flight.availableSeats,
      },
      state: { seatSelectionHandoff: this.handoff },
    });
  }

}
