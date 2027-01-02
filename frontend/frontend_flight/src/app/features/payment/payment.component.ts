
import { Component, OnInit, inject, signal, NgZone } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { PaymentService } from './services/payment.service';
import { AuthService } from '../../core/services/auth.service';

import {
  CreatePaymentOrderResponseDto,
  VerifyPaymentResponseDto,
} from '../../shared/models/payment.model';

declare var Razorpay: any;

type PaymentViewState =
  | 'loading'
  | 'ready'
  | 'processing'
  | 'success'
  | 'failed';

@Component({
  selector: 'app-payment',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './payment.component.html',
  styleUrl: './payment.component.css',
})
export class PaymentComponent implements OnInit {

  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly ngZone = inject(NgZone);

  private readonly paymentService = inject(PaymentService);
  private readonly authService = inject(AuthService);

  readonly viewState = signal<PaymentViewState>('loading');

  readonly verificationResult =
    signal<VerifyPaymentResponseDto | null>(null);

  readonly paymentOrder =
    signal<CreatePaymentOrderResponseDto | null>(null);

  readonly errorMessage = signal<string | null>(null);

  bookingId = 0;

  ngOnInit(): void {

    const idParam =
      this.route.snapshot.paramMap.get('bookingId');

    this.bookingId = idParam ? Number(idParam) : 0;

    if (!Number.isInteger(this.bookingId) || this.bookingId <= 0) {
      this.errorMessage.set('Invalid booking reference.');
      this.viewState.set('failed');
      return;
    }

    // Temporary independent testing:
    // Skip booking summary API and directly create payment order.
    this.viewState.set('ready');
  }

  // Create Razorpay order
  payNow(): void {

    if (!this.bookingId) {
      this.errorMessage.set('Invalid booking ID.');
      return;
    }

    this.viewState.set('processing');
    this.errorMessage.set(null);

    this.paymentService
      .createOrder({ bookingId: this.bookingId })
      .subscribe({

        next: (res) => {

          if (res.success && res.data) {

            this.paymentOrder.set(res.data);

            this.openRazorpayCheckout(res.data);

          } else {

            this.errorMessage.set(
              res.message || 'Could not create payment order.'
            );

            this.viewState.set('failed');
          }
        },

        error: (err) => {

          this.errorMessage.set(
            err?.error?.message ||
            'Unable to create payment order.'
          );

          this.viewState.set('failed');
        },
      });
  }

  // Open Razorpay Checkout
  private openRazorpayCheckout(
    order: CreatePaymentOrderResponseDto
  ): void {

    if (typeof Razorpay === 'undefined') {

      this.errorMessage.set(
        'Razorpay Checkout failed to load. Please refresh and try again.'
      );

      this.viewState.set('failed');
      return;
    }

    const user = this.authService.currentUser();

    const options = {

      key: order.razorpayKeyId,

      amount: order.amountInPaise,

      currency: order.currency,

      name: 'FlightTrust',

      description: `Flight booking payment #${order.bookingId}`,

      order_id: order.razorpayOrderId,

      prefill: {
        name: user?.fullName || '',
        email: user?.email || '',
      },

      theme: {
        color: '#0b1f3a',
      },

      handler: (response: {
        razorpay_order_id: string;
        razorpay_payment_id: string;
        razorpay_signature: string;
      }) => {

        this.ngZone.run(() => {

          this.verifyRazorpayPayment(
            response.razorpay_order_id,
            response.razorpay_payment_id,
            response.razorpay_signature
          );

        });
      },

      modal: {

        ondismiss: () => {

          this.ngZone.run(() => {

            // Do not automatically mark the payment as failed.
            // The customer may have completed payment through another flow.
            this.errorMessage.set(
              'Payment window closed. You can retry or check your payment status.'
            );

            this.viewState.set('ready');

          });
        },
      },
    };

    const rzp = new Razorpay(options);

    rzp.on('payment.failed', (response: any) => {

      this.ngZone.run(() => {

        const reason =
          response?.error?.description ||
          'Payment failed at the gateway.';

        this.errorMessage.set(reason);
        this.viewState.set('failed');

      });
    });

    rzp.open();
  }

  // Verify payment with backend
  private verifyRazorpayPayment(
    razorpayOrderId: string,
    razorpayPaymentId: string,
    razorpaySignature: string
  ): void {

    this.viewState.set('processing');

    this.paymentService
      .verifyPayment({

        bookingId: this.bookingId,

        razorpayOrderId,

        razorpayPaymentId,

        razorpaySignature,

      })
      .subscribe({

        next: (res) => {

          if (res.success && res.data) {

            this.verificationResult.set(res.data);

            this.viewState.set('success');

          } else {

            this.errorMessage.set(
              res.message || 'Payment verification failed.'
            );

            this.viewState.set('failed');
          }
        },

        error: (err) => {

          this.errorMessage.set(
            err?.error?.message ||
            'Payment verification failed.'
          );

          this.viewState.set('failed');
        },
      });
  }

  // Retry payment
  retryPayment(): void {

    this.errorMessage.set(null);

    this.viewState.set('ready');
  }

  // Navigate back
  goBack(): void {

    this.router.navigate(['/my-bookings']);
  }
}
