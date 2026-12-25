import { Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { CustomerPurchasesApi, OwnPurchase } from '@api/customer-purchases.api';
import { CrtButton } from '@shared/ui/button';
import { CrtEmptyState } from '@shared/ui/empty-state';
import { CrtLoadState } from '@shared/ui/load-state';
import { CrtPagination } from '@shared/ui/pagination';
import { publicRaffles } from '../shared/raffle-names';
import { TicketList } from '../shared/ticket-list';

/**
 * The contract has no list of every ticket: they are read per confirmed purchase, grouped here by
 * raffle, and only when asked for, to stay within the rate limit.
 */
@Component({
  selector: 'app-customer-tickets',
  imports: [
    FormsModule,
    RouterLink,
    CrtButton,
    CrtEmptyState,
    CrtLoadState,
    CrtPagination,
    TicketList,
  ],
  template: `
    <h1>Mis boletos</h1>
    <div class="filters">
      <div class="field">
        <label for="raffle">Sorteo</label>
        <select id="raffle" [ngModel]="raffle()" (ngModelChange)="filter($event)">
          <option value="">Todos</option>
          @for (item of raffles.all(); track item.id) {
            <option [value]="item.id">{{ item.name }}</option>
          }
        </select>
      </div>
    </div>

    @if (purchases.isLoading() || purchases.error()) {
      <app-crt-load-state [resource]="purchases" />
    } @else if (purchases.hasValue()) {
      @for (group of groups(); track group.eventId) {
        <section>
          <h2>{{ raffles.find(group.eventId)?.name ?? 'Sorteo' }}</h2>
          <ul class="cards">
            @for (item of group.items; track item.id) {
              <li>
                <h3>Compra {{ item.code }}</h3>
                <p class="hint">{{ item.units }} boletos · {{ item.createdOn }}</p>
                <app-ticket-list [purchaseId]="item.id" [reference]="item.code" />
              </li>
            }
          </ul>
        </section>
      } @empty {
        <app-crt-empty-state heading="Aún no tienes boletos emitidos">
          <p>Aparecen aquí cuando un pago queda confirmado.</p>
          <p><a routerLink="/account/compras">Ver el estado de mis compras</a></p>
        </app-crt-empty-state>
      }
      @if (groups().length) {
        <button appCrtButton variant="ghost" type="button" (click)="print()">
          Imprimir copia de los boletos visibles
        </button>
      }
      <app-crt-pagination
        [page]="page()"
        [hasNext]="purchases.value().hasNext"
        (go)="page.set($event)"
      />
    }
  `,
  styleUrl: '../shared/garage.scss',
})
export class Tickets {
  private readonly api = inject(CustomerPurchasesApi);
  protected readonly raffles = publicRaffles();
  protected readonly page = signal(1);
  protected readonly raffle = signal('');
  protected readonly purchases = rxResource({
    params: () => ({ page: this.page(), eventId: this.raffle() }),
    stream: ({ params }) => this.api.list({ ...params, status: 'CONFIRMED' }),
  });

  protected readonly groups = computed(() => {
    const groups = new Map<string, OwnPurchase[]>();
    const items = this.purchases.hasValue() ? this.purchases.value().items : [];
    for (const item of items) {
      groups.set(item.eventId, [...(groups.get(item.eventId) ?? []), item]);
    }
    return [...groups].map(([eventId, items]) => ({ eventId, items }));
  });

  protected filter(raffle: string): void {
    this.raffle.set(raffle);
    this.page.set(1);
  }

  protected print(): void {
    window.print();
  }
}
