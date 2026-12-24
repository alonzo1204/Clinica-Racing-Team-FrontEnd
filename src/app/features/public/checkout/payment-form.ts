import { Component, DestroyRef, inject, input, output, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { PaymentMethod, Purchase, ReceiptData } from '@api/checkout.models';
import { CrtButton } from '@shared/ui/button';

export interface Receipt {
  data: ReceiptData;
  file: File;
}

const TYPES = ['image/jpeg', 'image/png', 'image/webp'];
/** Backend default (`MEDIA_MAX_BYTES`); the server has the last word. */
const MAX_BYTES = 10 * 1024 * 1024;

/** Where to pay, and the proof of that payment. No bank credentials are ever asked. */
@Component({
  selector: 'app-payment-form',
  imports: [ReactiveFormsModule, CrtButton],
  templateUrl: './payment-form.html',
  styleUrl: './checkout.scss',
})
export class PaymentForm {
  readonly purchase = input.required<Purchase>();
  readonly methods = input.required<readonly PaymentMethod[]>();
  readonly busy = input(false);
  /** 0 to 100 while the image is being sent. */
  readonly progress = input<number | null>(null);
  readonly submitted = output<Receipt>();

  private readonly fb = inject(FormBuilder).nonNullable;
  protected readonly problem = signal('');
  protected readonly preview = signal<string | null>(null);
  private file: File | null = null;

  protected readonly form = this.fb.group({
    methodId: ['', Validators.required],
    reference: ['', [Validators.required, Validators.pattern(/^[a-zA-Z0-9./_-]{1,80}$/)]],
    operationAt: ['', Validators.required],
  });

  constructor() {
    inject(DestroyRef).onDestroy(() => this.release());
  }

  protected choose(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0] ?? null;
    this.release();
    this.file = null;
    this.problem.set('');
    if (!file) return;
    if (!TYPES.includes(file.type)) return this.problem.set('Usa una imagen JPG, PNG o WebP.');
    if (file.size > MAX_BYTES) return this.problem.set('La imagen supera los 10 MB.');
    this.file = file;
    this.preview.set(URL.createObjectURL(file));
  }

  protected submit(): void {
    const { methodId, reference, operationAt } = this.form.getRawValue();
    const paid = new Date(operationAt);
    if (this.form.invalid || Number.isNaN(paid.getTime())) {
      this.form.markAllAsTouched();
      this.problem.set('Completa el medio de pago, el número de operación y la fecha.');
      return;
    }
    if (paid.getTime() > Date.now())
      return this.problem.set('La fecha del pago no puede ser futura.');
    if (!this.file) return this.problem.set('Adjunta la imagen de tu comprobante.');
    this.problem.set('');
    const { total, version } = this.purchase();
    this.submitted.emit({
      file: this.file,
      data: { methodId, reference, operationAt: paid.toISOString(), amount: total, version },
    });
  }

  private release(): void {
    const url = this.preview();
    if (url) URL.revokeObjectURL(url);
    this.preview.set(null);
  }
}
