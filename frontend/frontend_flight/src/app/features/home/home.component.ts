import { Component } from '@angular/core';
import { FlightSearchPageComponent } from '../flight-search/pages/flight-search-page/flight-search-page.component';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [FlightSearchPageComponent],
  templateUrl: './home.component.html',
  styleUrl: './home.component.css',
})
export class HomeComponent {}
