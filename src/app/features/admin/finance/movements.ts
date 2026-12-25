import { Component, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { AdminFinanceApi, MovementStatus, VoidReason } from '@api/admin/admin-finance.api';
import { AdminSession } from '@core/auth/admin-session';
import { CrtButton } from '@shared/ui/button';
import { CrtLoadState } from '@shared/ui/load-state';
import { CrtPagination } from '@shared/ui/pagination';
import { money } from '@shared/util/format';
import { shortDate } from '../shared/common-fields';
import { adminOperation } from '../shared/operation';
import { AdminPageHeader } from '../shared/page-header';
import { CHANNELS, MOVEMENT } from './labels';

const VOID_REASONS: readonly (readonly [VoidReason, string])[] = [
  ['WRONG_AMOUNT', 'Importe equivocado'],
  ['WRONG_REFERENCE', 'Número de operación equivocado'],
  ['WRONG_DESTINATION', 'Destino equivocado'],
  ['WRONG_DATE', 'Fecha u hora equivocada'],
  ['DUPLICATE_ENTRY', 'Registrado dos veces'],
  ['NOT_IN_STATEMENT', 'No figura en el estado de cuenta'],
];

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

  protected readonly voidReasons = VOID_REASONS;
  protected readonly voiding = signal<{ id: string; version: number; label: string } | null>(null);
  protected readonly voidForm = this.fb.group({
    reason: ['', Validators.required],
    note: ['', [Validators.required, Validators.minLength(10), Validators.maxLength(200)]],
  });

  /** Mirrors the server rule; the server is the one that enforces it. */
  protected voidable(row: { source?: string | null; status?: string | null }): boolean {
    return row.source === 'MANUAL' && (row.status === 'UNMATCHED' || row.status === 'REVIEW');
  }

  protected startVoid(row: {
    id?: string | null;
    version?: number | null;
    amount?: string | null;
    currency?: string | null;
  }): void {
    if (!row.id || !row.version) return;
    this.voidForm.reset();
    this.voiding.set({
      id: row.id,
      version: row.version,
      label: money(row.amount, row.currency) ?? '',
    });
  }

  protected async confirmVoid(): Promise<void> {
    const target = this.voiding();
    if (!target) return;
    const { reason, note } = this.voidForm.getRawValue();
    if (this.voidForm.invalid || note.trim().length < 10) {
      this.voidForm.markAllAsTouched();
      this.op.error.set('Elige el motivo y explica lo ocurrido con al menos 10 caracteres.');
      return;
    }
    const saved = await this.op.run({
      ask: {
        title: 'Anular movimiento',
        message: `Se anulará el movimiento de ${target.label}. No se borra y no se puede deshacer.`,
        action: 'Anular',
      },
      task: () =>
        firstValueFrom(
          this.api.voidMovement(target.id, target.version, reason as VoidReason, note.trim()),
        ),
      done: 'Movimiento anulado.',
      reload: () => {
        this.voiding.set(null);
        this.movements.reload();
      },
    });
    if (saved) this.voidForm.reset();
  }

  protected choose(status: string): void {
    this.voiding.set(null);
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
