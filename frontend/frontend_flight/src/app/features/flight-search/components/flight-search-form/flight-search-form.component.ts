import { Component, EventEmitter, Input, Output, inject } from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import type {
  FlightRoute,
  FlightSearchCriteria,
} from '../../models/flight.interface';

export type { FlightSearchCriteria } from '../../models/flight.interface';

const trimmedRequiredValidator: ValidatorFn = (
  control: AbstractControl,
): ValidationErrors | null =>
  typeof control.value === 'string' && control.value.trim()
    ? null
    : { required: true };

function getLocalDateString(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

const notPastDateValidator: ValidatorFn = (
  control: AbstractControl,
): ValidationErrors | null => {
  const value = control.value;
  if (typeof value !== 'string' || !value) {
    return null;
  }

  return value < getLocalDateString(new Date()) ? { pastDate: true } : null;
};

const integerValidator: ValidatorFn = (
  control: AbstractControl,
): ValidationErrors | null =>
  Number.isInteger(control.value) ? null : { integer: true };

const differentCitiesValidator: ValidatorFn = (
  control: AbstractControl,
): ValidationErrors | null => {
  const source = control.get('source')?.value;
  const destination = control.get('destination')?.value;

  if (
    typeof source !== 'string' ||
    typeof destination !== 'string' ||
    !source.trim() ||
    !destination.trim()
  ) {
    return null;
  }

  return source.trim().toLowerCase() === destination.trim().toLowerCase()
    ? { sameCity: true }
    : null;
};

@Component({
  selector: 'app-flight-search-form',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './flight-search-form.component.html',
  styleUrl: './flight-search-form.component.css',
})
export class FlightSearchFormComponent {
  private readonly formBuilder = inject(FormBuilder);

  @Input() routes: FlightRoute[] = [];
  @Input() locationsLoading = false;
  @Input() locationsError: string | null = null;

  @Input()
  set initialCriteria(criteria: FlightSearchCriteria | null) {
    if (criteria) {
      this.searchForm.patchValue(criteria);
    }
  }

  @Output() readonly search = new EventEmitter<FlightSearchCriteria>();

  get minDepartureDate(): string {
    return getLocalDateString(new Date());
  }

  readonly searchForm = this.formBuilder.nonNullable.group(
    {
      source: ['', trimmedRequiredValidator],
      destination: ['', trimmedRequiredValidator],
      departureDate: ['', [Validators.required, notPastDateValidator]],
      passengers: [
        1,
        [
          Validators.required,
          Validators.min(1),
          Validators.max(9),
          integerValidator,
        ],
      ],
    },
    { validators: differentCitiesValidator },
  );

  get boardingLocations(): string[] {
    return [...new Set(this.routes.map((route) => route.source))].sort((a, b) =>
      a.localeCompare(b),
    );
  }

  get destinationLocations(): string[] {
    const source = this.searchForm.controls.source.value;
    return [
      ...new Set(
        this.routes
          .filter(
            (route) =>
              route.source === source &&
              route.destination.toLowerCase() !== source.toLowerCase(),
          )
          .map((route) => route.destination),
      ),
    ].sort((a, b) => a.localeCompare(b));
  }

  onSourceChanged(): void {
    const destination = this.searchForm.controls.destination.value;
    if (destination && !this.destinationLocations.includes(destination)) {
      this.searchForm.controls.destination.setValue('');
    }
  }

  onSubmit(): void {
    if (this.searchForm.invalid) {
      this.searchForm.markAllAsTouched();
      return;
    }

    const criteria = this.searchForm.getRawValue();
    this.search.emit({
      ...criteria,
      source: criteria.source.trim(),
      destination: criteria.destination.trim(),
    });
  }
}
