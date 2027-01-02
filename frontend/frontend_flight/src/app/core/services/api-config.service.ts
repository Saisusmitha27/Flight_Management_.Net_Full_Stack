import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root',
})
export class ApiConfigService {
  readonly baseUrl = 'http://localhost:5049/api';
}
