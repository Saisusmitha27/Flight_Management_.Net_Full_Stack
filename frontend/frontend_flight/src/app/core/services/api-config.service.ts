import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root',
})
export class ApiConfigService {
  readonly baseUrl = 'https://localhost:7046/api';
}
