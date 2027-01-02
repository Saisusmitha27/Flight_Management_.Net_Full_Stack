import { Routes } from '@angular/router';
import { LoginComponent } from './features/auth/login/login.component';
import { RegisterComponent } from './features/auth/register/register.component';
import { PaymentComponent } from './features/payment/payment.component';
import { authGuard } from './core/guards/auth.guard';
import { HomeComponent } from './features/home/home.component';
import { FlightSearchPageComponent } from './features/flight-search/pages/flight-search-page/flight-search-page.component';

export const routes: Routes = [
  { path: '', component: HomeComponent },
  { path: 'flights', component: FlightSearchPageComponent },
  {
    path: 'seat-selection/:flightId',
    loadComponent: () =>
      import('./features/seat-selection/components/seat-selection-page/seat-selection-page.component')
        .then((module) => module.SeatSelectionPageComponent),
  },
  {
    path: 'booking/:flightId',
    loadComponent: () =>
      import('./features/booking/components/seat-booking/seat-booking')
        .then((module) => module.SeatBookingComponent),
  },
  { path: 'login', component: LoginComponent },
  { path: 'register', component: RegisterComponent },
  { path: 'payment/:bookingId', component: PaymentComponent, canActivate: [authGuard] },
  { path: '**', redirectTo: 'login' },
];
