import { Component, DestroyRef, inject, input, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { PURCHASE_LABELS, PurchaseStatus } from '@api/checkout.models';
import { CustomerPurchasesApi, OwnPurchase } from '@api/customer-purchases.api';
import { toApiError, userMessage } from '@core/http/api-error';
import { CrtButton } from '@shared/ui/button';
import { CrtLoadState } from '@shared/ui/load-state';
import { publicRaffles } from '../shared/raffle-names';
import { TicketList } from '../shared/ticket-list';

const RESEND_WAIT_MS = 60_000;
const NOTIFIABLE: readonly PurchaseStatus[] = ['UNDER_REVIEW', 'PAYMENT_REJECTED', 'CONFIRMED'];

@Component({
  selector: 'app-purchase-detail',
  imports: [RouterLink, CrtButton, CrtLoadState, TicketList],
  template: `
    <p><a routerLink="/account/compras">← Mis compras</a></p>
    <h1>Detalle de compra</h1>
    @if (purchase.isLoading() || purchase.error()) {
      <app-crt-load-state [resource]="purchase" />
    } @else if (purchase.hasValue()) {
      @let item = purchase.value();
      @let raffle = raffles.find(item.eventId);
      <dl>
        <dt>Sorteo</dt>
        <dd>
          @if (raffle) {
            <a [routerLink]="['/sorteos', raffle.slug]">{{ raffle.name }}</a>
          } @else {
            No está en la lista pública de sorteos
          }
        </dd>
        <dt>Código de compra</dt>
        <dd>{{ item.code }}</dd>
        <dt>Estado</dt>
        <dd>{{ labels[item.status] }}</dd>
        @if (item.payment) {
          <dt>Pago</dt>
          <dd>{{ item.payment }}</dd>
        }
        @if (item.rejection) {
          <dt>Motivo del rechazo</dt>
          <dd>{{ item.rejection }}</dd>
        }
        <dt>Cantidad</dt>
        <dd>{{ item.units }} boletos</dd>
        <dt>Importe</dt>
        <dd>{{ item.totalLabel }}</dd>
        <dt>Registrada</dt>
        <dd>{{ item.createdOn }}</dd>
        @if (item.status === 'PENDING_PAYMENT') {
          <dt>Paga antes del</dt>
          <dd>{{ item.expiresOn }}</dd>
        }
      </dl>

      <p class="error" role="alert">{{ error() }}</p>
      <p role="status">{{ notice() }}</p>

      @if (item.status === 'PENDING_PAYMENT' || item.status === 'PAYMENT_REJECTED') {
        @if (raffle) {
          <p>
            <a [routerLink]="['/sorteos', raffle.slug, 'comprar']">Ir a pagar</a> y elige «Ver si
            tengo una compra pendiente».
          </p>
        }
      }

      @if (item.status === 'CONFIRMED' || item.status === 'UNDER_REVIEW') {
        <p class="hint">El aviso va al contacto de la compra. Aceptarlo no confirma su entrega.</p>
      }

      <p class="actions">
        <button
          appCrtButton
          variant="secondary"
          type="button"
          [disabled]="busy()"
          (click)="refresh()"
        >
          Actualizar estado
        </button>
        @if (notifiable(item)) {
          <button
            appCrtButton
            variant="secondary"
            type="button"
            [disabled]="busy() || waiting()"
            (click)="resend(item)"
          >
            Reenviar aviso
          </button>
        }
        @if (item.status === 'PENDING_PAYMENT') {
          <button
            appCrtButton
            variant="ghost"
            type="button"
            [disabled]="busy()"
            (click)="cancel(item)"
          >
            Cancelar compra
          </button>
        }
      </p>

      @if (item.status === 'CONFIRMED') {
        <h2>Boletos</h2>
        <app-ticket-list [purchaseId]="item.id" [reference]="item.code" />
      } @else {
        <p>Los boletos se emiten cuando el pago queda confirmado.</p>
      }
    }
  `,
  styleUrl: '../shared/garage.scss',
})
export class PurchaseDetail {
  readonly id = input.required<string>();

  private readonly api = inject(CustomerPurchasesApi);
  protected readonly raffles = publicRaffles();
  protected readonly labels = PURCHASE_LABELS;
  protected readonly purchase = rxResource({
    params: () => this.id(),
    stream: ({ params }) => this.api.detail(params),
  });

  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly notice = signal('');
  protected readonly waiting = signal(false);
  private timer?: ReturnType<typeof setTimeout>;
  /** Kept until the server answers, so a repeated press cannot queue a second notice. */
  private resendKey: string | null = null;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
  }

  protected notifiable(item: OwnPurchase): boolean {
    return NOTIFIABLE.includes(item.status);
  }

  protected refresh(): void {
    this.error.set('');
    this.notice.set('');
    this.purchase.reload();
  }

  protected async resend(item: OwnPurchase): Promise<void> {
    await this.run(async () => {
      this.resendKey ??= crypto.randomUUID();
      await firstValueFrom(this.api.resend(item.id, this.resendKey));
      this.resendKey = null;
      this.notice.set('Solicitud aceptada. El aviso se enviará al contacto de la compra.');
      this.wait();
    });
  }

  protected async cancel(item: OwnPurchase): Promise<void> {
    if (!window.confirm('¿Cancelar esta compra sin pagar?')) return;
    await this.run(async () => {
      this.purchase.set(await firstValueFrom(this.api.cancel(item.id, item.version)));
    });
  }

  private wait(): void {
    this.waiting.set(true);
    this.timer = setTimeout(() => this.waiting.set(false), RESEND_WAIT_MS);
  }

  private async run(task: () => Promise<void>): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    this.notice.set('');
    try {
      await task();
    } catch (error) {
      const failure = toApiError(error);
      if (failure.kind === 'rate-limit') this.wait();
      if (failure.kind === 'conflict') {
        this.error.set('El estado de la compra cambió. Actualiza antes de continuar.');
      } else {
        this.error.set(userMessage(failure));
      }
    } finally {
      this.busy.set(false);
    }
  }
}
