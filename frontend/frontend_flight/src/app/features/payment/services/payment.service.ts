import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ApiConfigService } from '../../../core/services/api-config.service';
import { ApiResponse } from '../../../shared/models/api-response.model';
import {
  BookingSummaryDto,
  CreatePaymentOrderRequestDto,
  CreatePaymentOrderResponseDto,
  PaymentStatusDto,
  VerifyPaymentRequestDto,
  VerifyPaymentResponseDto,
} from '../../../shared/models/payment.model';

@Injectable({
  providedIn: 'root',
})
export class PaymentService {
  private readonly http = inject(HttpClient);
  private readonly apiConfig = inject(ApiConfigService);

  getBookingSummary(bookingId: number): Observable<ApiResponse<BookingSummaryDto>> {
    return this.http.get<ApiResponse<BookingSummaryDto>>(
      `${this.apiConfig.baseUrl}/bookings/${bookingId}/summary`
    );
  }

  createOrder(
    payload: CreatePaymentOrderRequestDto
  ): Observable<ApiResponse<CreatePaymentOrderResponseDto>> {
    return this.http.post<ApiResponse<CreatePaymentOrderResponseDto>>(
      `${this.apiConfig.baseUrl}/Payment/create-order`,
      payload
    );
  }

  verifyPayment(
    payload: VerifyPaymentRequestDto
  ): Observable<ApiResponse<VerifyPaymentResponseDto>> {
    return this.http.post<ApiResponse<VerifyPaymentResponseDto>>(
      `${this.apiConfig.baseUrl}/Payment/verify`,
      payload
    );
  }

  markPaymentFailed(bookingId: number): Observable<ApiResponse<PaymentStatusDto>> {
    return this.http.post<ApiResponse<PaymentStatusDto>>(
      `${this.apiConfig.baseUrl}/Payment/fail/${bookingId}`,
      {}
    );
  }
}
