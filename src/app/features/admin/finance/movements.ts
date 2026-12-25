import { Component, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { AdminFinanceApi, MovementStatus } from '@api/admin/admin-finance.api';
import { AdminSession } from '@core/auth/admin-session';
import { CrtButton } from '@shared/ui/button';
import { CrtLoadState } from '@shared/ui/load-state';
import { CrtPagination } from '@shared/ui/pagination';
import { money } from '@shared/util/format';
import { shortDate } from '../shared/common-fields';
import { adminOperation } from '../shared/operation';
import { AdminPageHeader } from '../shared/page-header';
import { CHANNELS, MOVEMENT } from './labels';

const REF = [Validators.required, Validators.pattern(/^[a-zA-Z0-9./_-]{1,80}$/)];

@Component({
  selector: 'app-finance-movements',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    CrtButton,
    CrtLoadState,
    CrtPagination,
    AdminPageHeader,
  ],
  templateUrl: './movements.html',
  styleUrl: '../shared/panel.scss',
})
export class FinanceMovements {
  private readonly api = inject(AdminFinanceApi);
  protected readonly session = inject(AdminSession);
  private readonly fb = inject(FormBuilder).nonNullable;
  protected readonly op = adminOperation();
  protected readonly channels = CHANNELS;
  protected readonly labels = MOVEMENT;
  protected readonly money = money;
  protected readonly date = shortDate;

  protected readonly page = signal(1);
  protected readonly status = signal<MovementStatus | ''>('');
  protected readonly movements = rxResource({
    params: () =>
      this.session.has('finance.read') ? { page: this.page(), status: this.status() } : undefined,
    stream: ({ params }) => this.api.movements(params.page, params.status),
  });
  protected readonly methods = rxResource({
    params: () =>
      this.session.has('payment.verify') && this.session.has('payment.method.read')
        ? true
        : undefined,
    stream: () => this.api.methods(1),
  });

  protected readonly form = this.fb.group({
    methodId: ['', Validators.required],
    channel: ['YAPE', Validators.required],
    destination: ['', [Validators.required, Validators.maxLength(120)]],
    amount: ['', [Validators.required, Validators.pattern(/^(0|[1-9]\d{0,11})\.\d{2}$/)]],
    currency: ['PEN', [Validators.required, Validators.pattern(/^[A-Z]{3}$/)]],
    reference: ['', REF],
    externalId: ['', REF],
    evidenceRef: ['', REF],
    operationAt: ['', Validators.required],
  });

  protected choose(status: string): void {
    this.status.set(status as MovementStatus | '');
    this.page.set(1);
  }

  protected async record(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.op.error.set('Revisa los campos: importe con dos decimales y referencias sin espacios.');
      return;
    }
    const value = this.form.getRawValue();
    const saved = await this.op.run({
      ask: {
        title: 'Registrar movimiento',
        message: `${value.currency} ${value.amount}, operación ${value.reference}. Declaras haberlo visto en la cuenta.`,
        action: 'Registrar',
      },
      task: () =>
        firstValueFrom(
          this.api.recordMovement({
            ...value,
            operationAt: new Date(value.operationAt).toISOString(),
          }),
        ),
      done: 'Movimiento registrado.',
      reload: () => this.movements.reload(),
    });
    if (saved) this.form.reset();
  }
}
