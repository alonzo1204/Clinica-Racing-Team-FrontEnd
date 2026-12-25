import {
  Component,
  computed,
  DestroyRef,
  inject,
  input,
  linkedSignal,
  signal,
} from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { firstValueFrom, map } from 'rxjs';
import {
  AdminFinanceApi,
  Decision,
  DecisionReason,
  RejectReason,
} from '@api/admin/admin-finance.api';
import { AdminRafflesApi } from '@api/admin/admin-raffles.api';
import { PURCHASE_LABELS } from '@api/checkout.models';
import { AdminSession } from '@core/auth/admin-session';
import { CrtButton } from '@shared/ui/button';
import { CrtLoadState } from '@shared/ui/load-state';
import { CrtPagination } from '@shared/ui/pagination';
import { money } from '@shared/util/format';
import { shortDate } from '../shared/common-fields';
import { adminMessage } from '../shared/errors';
import { adminOperation } from '../shared/operation';
import { AdminPageHeader } from '../shared/page-header';
import { ATTEMPT, CLASSIFICATION } from './labels';

/**
 * Review of one payment. Approval and classification belong to the server; this screen puts the
 * declared data beside a verified movement and sends the operator's decision once.
 */
@Component({
  selector: 'app-finance-payment',
  imports: [RouterLink, CrtButton, CrtLoadState, CrtPagination, AdminPageHeader],
  templateUrl: './payment-detail.html',
  styleUrl: '../shared/panel.scss',
})
export class FinancePayment {
  readonly id = input.required<string>();

  private readonly api = inject(AdminFinanceApi);
  private readonly raffleApi = inject(AdminRafflesApi);
  protected readonly session = inject(AdminSession);
  protected readonly op = adminOperation();
  protected readonly labels = PURCHASE_LABELS;
  protected readonly attempts = ATTEMPT;
  protected readonly money = money;
  protected readonly date = shortDate;

  protected readonly purchase = rxResource({
    params: () => this.id(),
    stream: ({ params }) => this.api.purchase(params),
  });
  /** The first attempt listed is the latest one. */
  protected readonly attemptId = computed(() =>
    this.purchase.hasValue() ? (this.purchase.value().attempts?.[0]?.id ?? '') : '',
  );
  protected readonly attempt = rxResource({
    params: () =>
      this.attemptId() && this.session.has('payment.review')
        ? { purchase: this.id(), attempt: this.attemptId() }
        : undefined,
    stream: ({ params }) => this.api.attempt(params.purchase, params.attempt),
  });

  protected readonly movementPage = signal(1);
  protected readonly movements = rxResource({
    params: () => (this.session.has('finance.read') ? this.movementPage() : undefined),
    stream: ({ params }) => this.api.movements(params, 'UNMATCHED'),
  });
  protected readonly movementId = linkedSignal(() => {
    this.id();
    return '';
  });
  protected readonly movement = rxResource({
    params: () => this.movementId() || undefined,
    stream: ({ params }) => this.api.movement(params),
  });

  protected readonly history = rxResource({
    params: () => (this.session.has('audit.read') ? this.id() : undefined),
    stream: ({ params }) =>
      this.raffleApi.history(params, 1).pipe(map((result) => result.items ?? [])),
  });

  protected readonly receipt = signal('');
  protected readonly receiptError = signal('');
  protected readonly verdict = signal('');
  private url = '';
  /** Same decision, same key: a repeat after a lost answer returns the first result. */
  private lastKey: { signature: string; key: string } | null = null;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.hideReceipt());
  }

  protected async showReceipt(): Promise<void> {
    this.receiptError.set('');
    try {
      const blob = await firstValueFrom(this.api.receipt(this.id(), this.attemptId()));
      this.hideReceipt();
      this.url = URL.createObjectURL(blob);
      this.receipt.set(this.url);
    } catch (error) {
      this.receiptError.set(adminMessage(error));
    }
  }

  protected hideReceipt(): void {
    if (this.url) URL.revokeObjectURL(this.url);
    this.url = '';
    this.receipt.set('');
  }

  protected async review(): Promise<void> {
    const attempt = this.attempt.value();
    if (!attempt) return;
    await this.op.run({
      task: () =>
        firstValueFrom(this.api.review(this.id(), this.attemptId(), attempt.version ?? 0)),
      done: 'Comprobante en revisión.',
      reload: () => this.reload(),
    });
  }

  protected async reject(reason: string): Promise<void> {
    const attempt = this.attempt.value();
    const purchase = this.purchase.value();
    if (!attempt || !purchase) return;
    if (!reason) {
      this.op.error.set('Elige el motivo del rechazo.');
      return;
    }
    await this.op.run({
      ask: {
        title: 'Rechazar comprobante',
        message: `Compra ${purchase.code}: el comprador verá el motivo y podrá enviar otro.`,
        action: 'Rechazar',
      },
      task: () =>
        firstValueFrom(
          this.api.reject(
            this.id(),
            this.attemptId(),
            attempt.version ?? 0,
            reason as RejectReason,
          ),
        ),
      done: 'Comprobante rechazado.',
      reload: () => this.reload(),
    });
  }

  protected async decide(approve: boolean, reason: string): Promise<void> {
    const attempt = this.attempt.value();
    const purchase = this.purchase.value();
    const movement = this.movement.hasValue() ? this.movement.value() : null;
    if (!attempt || !purchase || !movement?.id) return;
    if (!reason) {
      this.op.error.set('Indica cómo verificaste el movimiento.');
      return;
    }
    const fields = {
      movementId: movement.id,
      purchaseId: this.id(),
      attemptId: this.attemptId(),
      version: attempt.version ?? 0,
      purchaseVersion: purchase.version ?? 0,
      movementVersion: movement.version ?? 0,
      reason: reason as DecisionReason,
    };
    const signature = JSON.stringify([approve, fields]);
    if (this.lastKey?.signature !== signature) {
      this.lastKey = { signature, key: crypto.randomUUID() };
    }
    const decision: Decision = { ...fields, idempotencyKey: this.lastKey.key };
    this.verdict.set('');
    const action = approve ? 'Aprobar pago' : 'Clasificar sin aprobar';
    await this.op.run({
      ask: {
        title: action,
        message:
          `Compra ${purchase.code}: esperado ${money(attempt.expected, attempt.currency)}, ` +
          `movimiento ${money(movement.amount, movement.currency)}. ` +
          (approve
            ? 'Si coincide, se confirma la compra y se emiten sus boletos. No se puede deshacer.'
            : 'No emite boletos.'),
        action,
      },
      task: async () => {
        const result = await firstValueFrom(this.api.decide(approve, decision));
        const found = CLASSIFICATION[result.classification] ?? result.classification;
        this.verdict.set(
          result.approvalId
            ? 'Pago aprobado por el servidor.'
            : `No aprobado. Resultado del servidor: ${found}.`,
        );
      },
      done: 'Decisión registrada.',
      reload: () => this.reload(),
    });
  }

  private reload(): void {
    this.purchase.reload();
    this.attempt.reload();
    this.movements.reload();
    this.movement.reload();
  }
}
