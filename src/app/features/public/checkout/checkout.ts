import {
  Component,
  computed,
  DestroyRef,
  inject,
  input,
  linkedSignal,
  signal,
} from '@angular/core';
import { rxResource, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { firstValueFrom, from } from 'rxjs';
import { CheckoutApi, Order } from '@api/checkout.api';
import { Participation, Purchase } from '@api/checkout.models';
import { RaffleApi } from '@api/raffle.api';
import { CustomerSession } from '@core/auth/customer-session';
import { ApiError, toApiError, userMessage } from '@core/http/api-error';
import { CrtButton } from '@shared/ui/button';
import { CrtLoadState } from '@shared/ui/load-state';
import { CrtSectionHeading } from '@shared/ui/section-heading';
import { dateTime } from '@shared/util/format';
import { usePageSeo } from '../page';
import { Leavable } from './checkout.providers';
import { OrderDraft, OrderForm } from './order-form';
import { PaymentForm, Receipt } from './payment-form';

/** The request may or may not have reached the server. */
const UNKNOWN = ['network', 'timeout', 'server', 'unknown'];

/**
 * Purchase of raffle tickets. The server decides availability, amounts, state and numbers; this
 * page only keeps, in memory, what is needed to continue: nothing survives a reload.
 */
@Component({
  selector: 'app-checkout',
  imports: [RouterLink, CrtButton, CrtLoadState, CrtSectionHeading, OrderForm, PaymentForm],
  templateUrl: './checkout.html',
  styleUrl: './checkout.scss',
  host: { '(window:beforeunload)': 'warnUnload($event)' },
})
export class Checkout implements Leavable {
  readonly slug = input.required<string>();

  private readonly api = inject(CheckoutApi);
  private readonly raffles = inject(RaffleApi);
  protected readonly session = inject(CustomerSession);

  /** Restoring first means a signed in customer is never treated as a guest. */
  private readonly ready = rxResource({ stream: () => from(this.session.restore()) });
  private readonly found = computed(() => (this.ready.isLoading() ? undefined : this.slug()));
  protected readonly raffle = rxResource({
    params: () => this.found(),
    stream: ({ params }) => this.raffles.detail(params),
  });
  protected readonly options = rxResource({
    params: () => this.found(),
    stream: ({ params }) => this.api.options(params),
  });
  protected readonly terms = rxResource({
    params: () => this.found(),
    stream: ({ params }) => this.raffles.terms(params),
  });

  protected readonly view = computed(() => {
    if (!this.raffle.hasValue() || !this.options.hasValue() || !this.terms.hasValue()) return null;
    const raffle = this.raffle.value();
    const { methods, policy } = this.options.value();
    const terms = this.terms.value();
    const open = !!raffle?.eligible && !!policy && !!terms && methods.length > 0;
    return { raffle, methods, policy, terms, open };
  });

  protected readonly purchase = signal<Purchase | null>(null);
  protected readonly participation = signal<Participation | null>(null);
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly progress = signal<number | null>(null);
  /** An order sent without a known answer. Only this exact order may be sent again. */
  protected readonly uncertain = signal<Order | null>(null);
  /** Rejected payments can be sent again. */
  protected readonly paying = linkedSignal(() => {
    const status = this.purchase()?.status;
    return status === 'PENDING_PAYMENT' || status === 'PAYMENT_REJECTED';
  });
  protected readonly deadline = computed(() => dateTime(this.purchase()?.expiresAt));

  private guestToken: string | null = null;
  private pendingChecked = false;

  constructor() {
    usePageSeo(() => ({
      path: `/sorteos/${this.slug()}/comprar`,
      title: 'Participar en el sorteo · CRT',
      noindex: true,
    }));
    this.session.ended$.pipe(takeUntilDestroyed(inject(DestroyRef))).subscribe(() => this.forget());
  }

  leaveWarning(): string | null {
    if (this.uncertain() || this.busy()) {
      return 'Hay una operación sin confirmar. Si sales, no podrás comprobarla desde aquí.';
    }
    if (this.paying() && this.guestToken) {
      return 'Aún no envías tu comprobante. Si sales, no podrás pagar esta reserva como invitado.';
    }
    return null;
  }

  protected warnUnload(event: Event): void {
    if (this.leaveWarning()) event.preventDefault();
  }

  /** A member may already have an unfinished purchase of this raffle. */
  protected async resume(): Promise<void> {
    const raffle = this.view()?.raffle;
    if (!raffle || !this.session.isAuthenticated() || this.pendingChecked) return;
    await this.run(async () => {
      const found = await firstValueFrom(this.api.pending(raffle.id, await this.authorization()));
      this.pendingChecked = true;
      if (found) this.show(found);
      else this.error.set('No tienes compras pendientes en este sorteo.');
    });
  }

  protected async confirm(draft: OrderDraft): Promise<void> {
    const terms = this.options.hasValue() && this.terms.hasValue() ? this.terms.value() : null;
    if (!terms?.id) return;
    await this.send({
      ...draft,
      termsId: terms.id,
      accepted: true,
      idempotencyKey: crypto.randomUUID(),
    });
  }

  /** User initiated: the same identifier means the server cannot create a second purchase. */
  protected async checkAgain(): Promise<void> {
    const order = this.uncertain();
    if (order) await this.send(order);
  }

  protected async pay(receipt: Receipt): Promise<void> {
    const current = this.purchase();
    if (!current) return;
    await this.run(
      async () => {
        const authorization = await this.authorization();
        this.progress.set(0);
        await new Promise<void>((resolve, reject) =>
          this.api.submitReceipt(current.id, authorization, receipt.data, receipt.file).subscribe({
            next: ({ progress, purchase }) => {
              this.progress.set(progress);
              if (purchase) this.show(purchase);
            },
            error: reject,
            complete: resolve,
          }),
        );
      },
      // Whatever happened, the server knows whether the receipt arrived.
      async (failure) => {
        const latest = await this.reload(current.id);
        if (!latest) {
          return 'No pudimos comprobar si el comprobante llegó. Actualiza el estado antes de reenviarlo.';
        }
        if (latest.attempts > current.attempts) return '';
        return UNKNOWN.includes(failure.kind)
          ? 'No pudimos enviar el comprobante. Comprobamos que aún no llegó: puedes reintentarlo.'
          : userMessage(failure);
      },
    );
    this.progress.set(null);
  }

  protected async refresh(): Promise<void> {
    const current = this.purchase();
    if (!current) return;
    await this.run(async () => {
      const authorization = await this.authorization();
      this.show(await firstValueFrom(this.api.purchase(current.id, authorization)));
      if (this.purchase()?.status === 'CONFIRMED') {
        this.participation.set(await firstValueFrom(this.api.tickets(current.id, authorization)));
      }
    });
  }

  protected async cancel(): Promise<void> {
    const current = this.purchase();
    if (!current || !window.confirm('¿Cancelar esta compra sin pagar?')) return;
    await this.run(async () => {
      const authorization = await this.authorization();
      this.show(await firstValueFrom(this.api.cancel(current.id, authorization, current.version)));
    });
  }

  private async send(order: Order): Promise<void> {
    await this.run(
      async () => {
        if (!this.session.isAuthenticated() && !this.guestToken) {
          this.guestToken = await firstValueFrom(this.api.guestSession(this.slug()));
        }
        const authorization = await this.authorization();
        const bought = await firstValueFrom(this.api.buy(this.slug(), authorization, order));
        this.uncertain.set(null);
        this.show(bought);
      },
      async (failure) => {
        // A guest session that was never opened means the order was never sent.
        if (UNKNOWN.includes(failure.kind) && (this.guestToken || this.session.isAuthenticated())) {
          this.uncertain.set(order);
          return 'No sabemos si tu compra se registró. No la repitas: pulsa «Comprobar».';
        }
        // After a lost answer only a definitive one releases the order: a limit or an expired
        // session says nothing about the first attempt, and a new order could duplicate it.
        if (this.uncertain() && !['conflict', 'validation'].includes(failure.kind)) {
          return userMessage(failure) + ' Aún no sabemos si tu compra se registró.';
        }
        this.uncertain.set(null);
        if (failure.kind === 'conflict') {
          this.raffle.reload();
          this.options.reload();
          this.terms.reload();
          return 'La compra no se registró: cambiaron las bases, la disponibilidad o el estado del sorteo, o llegaste al límite de compras. Revisa e inténtalo de nuevo.';
        }
        if (failure.kind === 'authentication') {
          this.guestToken = null;
          return 'Tu sesión de compra venció. Vuelve a confirmar.';
        }
        return userMessage(failure);
      },
    );
  }

  private async reload(id: string): Promise<Purchase | null> {
    try {
      const latest = await firstValueFrom(this.api.purchase(id, await this.authorization()));
      this.show(latest);
      return latest;
    } catch {
      return null;
    }
  }

  private show(purchase: Purchase): void {
    this.purchase.set(purchase);
    this.participation.set(null);
  }

  private async authorization(): Promise<string> {
    if (this.guestToken) return `Guest ${this.guestToken}`;
    const token = await this.session.ensureFresh();
    if (!token) throw new ApiError('authentication', 401);
    return `Bearer ${token}`;
  }

  private forget(): void {
    this.purchase.set(null);
    this.participation.set(null);
    this.uncertain.set(null);
    this.pendingChecked = false;
  }

  /** One operation at a time: a second click does nothing. */
  private async run(
    task: () => Promise<void>,
    explain: (failure: ApiError) => Promise<string> | string = userMessage,
  ): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    try {
      await task();
    } catch (error) {
      this.error.set(await explain(toApiError(error)));
    } finally {
      this.busy.set(false);
    }
  }
}
