import { Component, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { AdminFinanceApi } from '@api/admin/admin-finance.api';
import { PURCHASE_LABELS, PURCHASE_STATUSES } from '@api/checkout.models';
import { CrtLoadState } from '@shared/ui/load-state';
import { CrtPagination } from '@shared/ui/pagination';
import { money } from '@shared/util/format';
import { shortDate } from '../shared/common-fields';
import { AdminPageHeader } from '../shared/page-header';

/** The backend filters purchases by state and raffle only. */
@Component({
  selector: 'app-finance-payments',
  imports: [RouterLink, CrtLoadState, CrtPagination, AdminPageHeader],
  template: `
    <app-admin-page-header heading="Bandeja de pagos">
      <a routerLink="/admin/finanzas">Finanzas</a>
    </app-admin-page-header>
    <label class="field">
      Estado de la compra
      <select #state (change)="choose(state.value)">
        <option value="">Todos</option>
        @for (option of statuses; track option) {
          <option [value]="option" [selected]="option === status()">{{ labels[option] }}</option>
        }
      </select>
    </label>

    @if (purchases.isLoading() || purchases.error()) {
      <app-crt-load-state [resource]="purchases" />
    } @else if (purchases.hasValue()) {
      <div class="scroll" role="region" tabindex="0" aria-label="Compras">
        <table>
          <thead>
            <tr>
              <th scope="col">Referencia</th>
              <th scope="col">Estado</th>
              <th scope="col">Importe</th>
              <th scope="col">Registrada</th>
            </tr>
          </thead>
          <tbody>
            @for (row of purchases.value().items; track row.id) {
              <tr>
                <td>
                  <a [routerLink]="[row.id]">{{ row.code }}</a>
                </td>
                <td>{{ labels[row.status!] }}</td>
                <td>{{ money(row.total, row.currency) }}</td>
                <td>{{ date(row.createdAt) }}</td>
              </tr>
            } @empty {
              <tr>
                <td colspan="4">No hay compras con este estado.</td>
              </tr>
            }
          </tbody>
        </table>
      </div>
      <app-crt-pagination
        [page]="page()"
        [hasNext]="purchases.value().items?.length === 20"
        (go)="page.set($event)"
      />
    }
  `,
  styleUrl: '../shared/panel.scss',
})
export class FinancePayments {
  private readonly api = inject(AdminFinanceApi);
  protected readonly statuses = PURCHASE_STATUSES;
  protected readonly labels = PURCHASE_LABELS;
  protected readonly money = money;
  protected readonly date = shortDate;
  protected readonly page = signal(1);
  protected readonly status = signal('UNDER_REVIEW');
  protected readonly purchases = rxResource({
    params: () => ({ page: this.page(), status: this.status() }),
    stream: ({ params }) => this.api.purchases(params.page, params.status, ''),
  });

  protected choose(status: string): void {
    this.status.set(status);
    this.page.set(1);
  }
}
