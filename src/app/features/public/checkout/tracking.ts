import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { CheckoutApi, ContactChannel } from '@api/checkout.api';
import { Participation, PurchaseStatus } from '@api/checkout.models';
import { toApiError, userMessage } from '@core/http/api-error';
import { CrtButton } from '@shared/ui/button';
import { CrtSectionHeading } from '@shared/ui/section-heading';
import { usePageSeo } from '../page';

const UUID = /^\s*[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\s*$/i;

const STATUS: Record<PurchaseStatus, string> = {
  PENDING_PAYMENT: 'Pago pendiente',
  UNDER_REVIEW: 'Comprobante recibido, pago en revisión',
  PAYMENT_REJECTED: 'Pago rechazado',
  EXPIRED: 'Reserva vencida',
  CANCELLED: 'Compra cancelada',
  CONFIRMED: 'Pago confirmado',
};

/**
 * Guest purchase lookup. The code alone shows nothing: a one time code goes to the original
 * contact, and the resulting read permission stays in memory.
 */
@Component({
  selector: 'app-tracking',
  imports: [ReactiveFormsModule, RouterLink, CrtButton, CrtSectionHeading],
  templateUrl: './tracking.html',
  styleUrl: './checkout.scss',
})
export class Tracking {
  private readonly api = inject(CheckoutApi);
  private readonly fb = inject(FormBuilder).nonNullable;

  protected readonly step = signal<'request' | 'verify'>('request');
  protected readonly result = signal<Participation | null>(null);
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly labels = STATUS;

  protected readonly start = this.fb.group({
    code: ['', [Validators.required, Validators.pattern(UUID)]],
    channel: this.fb.control<ContactChannel>('EMAIL_OTP'),
  });
  protected readonly proof = this.fb.control(
    '',
    Validators.pattern(/^\s*([0-9]{6}|[\w-]{43})\s*$/),
  );

  constructor() {
    usePageSeo(() => ({ path: '/seguimiento', title: 'Consultar mi compra · CRT', noindex: true }));
  }

  protected async request(): Promise<void> {
    if (this.start.invalid) return this.start.markAllAsTouched();
    const { code, channel } = this.start.getRawValue();
    await this.run(async () => {
      await firstValueFrom(this.api.requestAccess(code.trim().toLowerCase(), channel));
      this.step.set('verify');
    });
  }

  protected async verify(): Promise<void> {
    const proof = this.proof.value.trim();
    if (!proof || this.proof.invalid) {
      this.error.set('Escribe el código completo tal como llegó.');
      return;
    }
    const { code, channel } = this.start.getRawValue();
    await this.run(async () => {
      const grant = await firstValueFrom(
        this.api.exchange(code.trim().toLowerCase(), channel, proof),
      );
      this.result.set(
        await firstValueFrom(this.api.tickets(grant.purchaseId, `Purchase ${grant.token}`)),
      );
      this.proof.reset('');
    });
  }

  protected restart(): void {
    this.result.set(null);
    this.step.set('request');
    this.proof.reset('');
    this.error.set('');
  }

  private async run(task: () => Promise<void>): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    try {
      await task();
    } catch (error) {
      const failure = toApiError(error);
      this.error.set(
        failure.kind === 'authentication'
          ? 'El código de verificación no es válido o ya venció.'
          : userMessage(failure),
      );
    } finally {
      this.busy.set(false);
    }
  }
}
