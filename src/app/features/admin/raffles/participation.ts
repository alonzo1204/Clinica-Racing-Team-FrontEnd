import { Component, inject, input, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { firstValueFrom } from 'rxjs';
import { AdminRafflesApi, PurchaseFilter } from '@api/admin/admin-raffles.api';
import { PURCHASE_LABELS, PURCHASE_STATUSES } from '@api/checkout.models';
import { AdminSession } from '@core/auth/admin-session';
import { CrtLoadState } from '@shared/ui/load-state';
import { CrtPagination } from '@shared/ui/pagination';
import { money } from '@shared/util/format';
import { shortDate } from '../shared/common-fields';
import { adminMessage } from '../shared/errors';
import { RaffleHeader } from './raffle-header';

const PAGE_SIZE = 20;

/** Read only and paginated by the server: nothing is downloaded whole or generated here. */
@Component({
  selector: 'app-raffle-participation',
  imports: [CrtLoadState, CrtPagination, RaffleHeader],
  templateUrl: './participation.html',
  styleUrl: '../shared/panel.scss',
})
export class RaffleParticipation {
  readonly id = input.required<string>();

  private readonly api = inject(AdminRafflesApi);
  protected readonly session = inject(AdminSession);
  protected readonly statuses = PURCHASE_STATUSES;
  protected readonly labels = PURCHASE_LABELS;
  protected readonly date = shortDate;
  protected readonly money = money;
  protected readonly size = PAGE_SIZE;

  protected readonly purchasePage = signal(1);
  protected readonly purchaseStatus = signal<PurchaseFilter | ''>('');
  protected readonly participantPage = signal(1);
  protected readonly ticketPage = signal(1);
  protected readonly ticketStatus = signal<'AVAILABLE' | 'ASSIGNED' | ''>('');
  protected readonly historyPage = signal(1);
  protected readonly names = signal<Record<string, string>>({});

  protected readonly raffle = rxResource({
    params: () => this.id(),
    stream: ({ params }) => this.api.detail(params),
  });
  protected readonly purchases = rxResource({
    params: () =>
      this.session.has('purchase.read')
        ? { id: this.id(), page: this.purchasePage(), status: this.purchaseStatus() }
        : undefined,
    stream: ({ params }) => this.api.purchases(params.id, params.page, params.status),
  });
  protected readonly participants = rxResource({
    params: () =>
      this.session.has('participant.read')
        ? { id: this.id(), page: this.participantPage() }
        : undefined,
    stream: ({ params }) => this.api.participants(params.id, params.page),
  });
  protected readonly summary = rxResource({
    params: () => (this.session.has('ticket.manage') ? this.id() : undefined),
    stream: ({ params }) => this.api.ticketSummary(params),
  });
  protected readonly tickets = rxResource({
    params: () =>
      this.session.has('ticket.manage')
        ? { id: this.id(), page: this.ticketPage(), status: this.ticketStatus() }
        : undefined,
    stream: ({ params }) => this.api.tickets(params.id, params.page, params.status),
  });
  protected readonly history = rxResource({
    params: () =>
      this.session.has('audit.read') ? { id: this.id(), page: this.historyPage() } : undefined,
    stream: ({ params }) => this.api.history(params.id, params.page),
  });

  protected choosePurchases(status: string): void {
    this.purchaseStatus.set(status as PurchaseFilter | '');
    this.purchasePage.set(1);
  }

  protected chooseTickets(status: string): void {
    this.ticketStatus.set(status as 'AVAILABLE' | 'ASSIGNED' | '');
    this.ticketPage.set(1);
  }

  /** One name at a time and only on request: documents and contacts are never shown. */
  protected async reveal(customerId: string): Promise<void> {
    let name: string;
    try {
      const customer = await firstValueFrom(this.api.customer(customerId));
      name = `${customer.firstName} ${customer.lastName}`;
    } catch (error) {
      name = adminMessage(error);
    }
    this.names.update((names) => ({ ...names, [customerId]: name }));
  }
}
