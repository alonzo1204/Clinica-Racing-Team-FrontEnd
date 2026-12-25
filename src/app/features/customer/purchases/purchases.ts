import { Component, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { PURCHASE_LABELS, PURCHASE_STATUSES } from '@api/checkout.models';
import { CustomerPurchasesApi } from '@api/customer-purchases.api';
import { CrtEmptyState } from '@shared/ui/empty-state';
import { CrtLoadState } from '@shared/ui/load-state';
import { CrtPagination } from '@shared/ui/pagination';
import { publicRaffles } from '../shared/raffle-names';

@Component({
  selector: 'app-customer-purchases',
  imports: [FormsModule, RouterLink, CrtEmptyState, CrtLoadState, CrtPagination],
  template: `
    <h1>Mis compras</h1>
    <div class="filters">
      <div class="field">
        <label for="status">Estado</label>
        <select id="status" [ngModel]="status()" (ngModelChange)="filter($event, raffle())">
          <option value="">Todos</option>
          @for (option of statuses; track option) {
            <option [value]="option">{{ labels[option] }}</option>
          }
        </select>
      </div>
      <div class="field">
        <label for="raffle">Sorteo</label>
        <select id="raffle" [ngModel]="raffle()" (ngModelChange)="filter(status(), $event)">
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
      @if (purchases.value().items.length) {
        <ul class="cards">
          @for (item of purchases.value().items; track item.id) {
            <li>
              <h2>{{ raffles.find(item.eventId)?.name ?? 'Sorteo' }}</h2>
              <p>{{ labels[item.status] }}</p>
              @if (item.payment) {
                <p class="hint">{{ item.payment }}</p>
              }
              <p>{{ item.units }} boletos · {{ item.totalLabel }}</p>
              <p class="hint">{{ item.createdOn }} · Código {{ item.code }}</p>
              <a [routerLink]="['/account/compras', item.id]">Ver detalle</a>
            </li>
          }
        </ul>
      } @else {
        <app-crt-empty-state heading="No hay compras para mostrar">
          <p><a routerLink="/sorteos">Ver los sorteos</a></p>
          <p>
            <a routerLink="/account/reclamar">Agregar una compra que hice sin cuenta</a>
          </p>
        </app-crt-empty-state>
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
export class Purchases {
  private readonly api = inject(CustomerPurchasesApi);
  protected readonly raffles = publicRaffles();
  protected readonly statuses = PURCHASE_STATUSES;
  protected readonly labels = PURCHASE_LABELS;

  protected readonly page = signal(1);
  protected readonly status = signal('');
  protected readonly raffle = signal('');
  protected readonly purchases = rxResource({
    params: () => ({ page: this.page(), status: this.status(), eventId: this.raffle() }),
    stream: ({ params }) => this.api.list(params),
  });

  protected filter(status: string, raffle: string): void {
    this.status.set(status);
    this.raffle.set(raffle);
    this.page.set(1);
  }
}
