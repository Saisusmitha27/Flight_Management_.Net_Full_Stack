import { Injectable, inject, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { ApiConfigService } from './api-config.service';
import { ApiResponse } from '../../shared/models/api-response.model';
import {
  AuthUserDto,
  LoginRequestDto,
  LoginResponseDto,
  RegisterRequestDto,
  RegisterResponseDto,
  UserProfileDto,
} from '../../shared/models/auth.model';

const TOKEN_KEY = 'flighttrust_token';
const USER_KEY = 'flighttrust_user';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly apiConfig = inject(ApiConfigService);

  private readonly currentUserSignal = signal<AuthUserDto | null>(this.loadStoredUser());

  readonly currentUser = this.currentUserSignal.asReadonly();
  readonly isAuthenticated = computed(() => !!this.getToken() && !!this.currentUserSignal());
  readonly isAdmin = computed(() => this.currentUserSignal()?.role === 'Admin');

  register(payload: RegisterRequestDto): Observable<ApiResponse<RegisterResponseDto>> {
    return this.http.post<ApiResponse<RegisterResponseDto>>(
      `${this.apiConfig.baseUrl}/auth/register`,
      payload
    );
  }

  login(payload: LoginRequestDto): Observable<ApiResponse<LoginResponseDto>> {
    return this.http
      .post<ApiResponse<LoginResponseDto>>(`${this.apiConfig.baseUrl}/auth/login`, payload)
      .pipe(
        tap((res) => {
          if (res.success && res.data) {
            localStorage.setItem(TOKEN_KEY, res.data.token);
            localStorage.setItem(USER_KEY, JSON.stringify(res.data.user));
            this.currentUserSignal.set(res.data.user);
          }
        })
      );
  }

  getMe(): Observable<ApiResponse<UserProfileDto>> {
    return this.http.get<ApiResponse<UserProfileDto>>(`${this.apiConfig.baseUrl}/auth/me`);
  }

  logout(): void {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    this.currentUserSignal.set(null);
    this.router.navigate(['/login']);
  }

  getToken(): string | null {
    return localStorage.getItem(TOKEN_KEY);
  }

  private loadStoredUser(): AuthUserDto | null {
    const raw = localStorage.getItem(USER_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as AuthUserDto;
    } catch {
      return null;
    }
  }
}
