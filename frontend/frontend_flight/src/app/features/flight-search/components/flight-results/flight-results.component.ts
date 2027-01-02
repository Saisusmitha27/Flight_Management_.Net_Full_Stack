import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { Flight } from '../../models/flight.interface';

@Component({
  selector: 'app-flight-results',
  standalone: true,
  imports: [CurrencyPipe, DatePipe],
  templateUrl: './flight-results.component.html',
  styleUrl: './flight-results.component.css',
})
export class FlightResultsComponent {
  @Input() flights: Flight[] = [];
  @Input() loading = false;
  @Input() error: string | null = null;

  @Output() readonly flightSelected = new EventEmitter<number>();

  selectFlight(flightId: number): void {
    this.flightSelected.emit(flightId);
  }

  getFlightDuration(flight: Flight): string {
    const departureTime = Date.parse(flight.departureTime);
    const arrivalTime = Date.parse(flight.arrivalTime);

    if (Number.isNaN(departureTime) || Number.isNaN(arrivalTime)) {
      return 'Duration unavailable';
    }

    let duration = arrivalTime - departureTime;
    if (duration < 0) {
      duration += 24 * 60 * 60 * 1000;
    }
    if (duration < 0) {
      return 'Duration unavailable';
    }

    const totalMinutes = Math.floor(duration / 60000);
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    return `${hours}h ${minutes}m`;
  }
}
