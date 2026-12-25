import { Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { AdminOperationsApi } from '@api/admin/admin-operations.api';
import { AdminSession } from '@core/auth/admin-session';
import { CrtLoadState } from '@shared/ui/load-state';
import { shortDate } from '../shared/common-fields';
import { BarRow, BarTable } from '../shared/bar-table';
import { AdminPageHeader } from '../shared/page-header';
import { INTERACTION } from './labels';

const rows = (
  list:
    | readonly {
        type?: string | null;
        term?: string | null;
        id?: string | null;
        current?: string | null;
        previous?: string | null;
      }[]
    | null
    | undefined,
): BarRow[] =>
  (list ?? []).map((item) => ({
    label: [item.term ?? INTERACTION[item.type ?? ''] ?? item.type, item.id]
      .filter(Boolean)
      .join(' · '),
    value: Number(item.current),
    previous: Number(item.previous),
  }));

/** Public interaction figures from the server. No sales or revenue are derived from them. */
@Component({
  selector: 'app-analytics',
  imports: [RouterLink, CrtLoadState, BarTable, AdminPageHeader],
  template: `
    <app-admin-page-header heading="Analítica" />
    <label class="field">
      Periodo
      <select #period (change)="days.set(+period.value)">
        <option value="7">Últimos 7 días</option>
        <option value="30" selected>Últimos 30 días</option>
        <option value="90">Últimos 90 días</option>
      </select>
    </label>
    <p class="note">
      Interacciones de la web en los últimos {{ days() }} días, comparadas por el servidor con los
      {{ days() }} anteriores. No son ventas ni ingresos.
    </p>
    @if (session.has('finance.read')) {
      <p>
        Los importes aprobados se ven por sorteo y moneda en
        <a routerLink="/admin/finanzas">Finanzas</a>.
      </p>
    }

    @if (report.isLoading() || report.error()) {
      <app-crt-load-state [resource]="report" />
    } @else if (report.hasValue()) {
      <app-bar-table caption="Interacciones por tipo" heading="Tipo" [rows]="totals()" />
      <app-bar-table caption="Contenido más visto" heading="Elemento" [rows]="top()" />
      <h2>Promociones vigentes</h2>
      <ul>
        @for (promotion of report.value().promotions; track promotion.id) {
          <li>
            {{ promotion.name }} · hasta {{ date(promotion.endsAt) }}
            @if (promotion.expiringSoon) {
              · Termina pronto
            }
          </li>
        } @empty {
          <li>Sin promociones informadas.</li>
        }
      </ul>
    }

    @if (demand.isLoading() || demand.error()) {
      <app-crt-load-state [resource]="demand" />
    } @else if (demand.hasValue()) {
      <app-bar-table caption="Búsquedas" heading="Término" [rows]="terms()" />
    }
  `,
  styleUrl: '../shared/panel.scss',
})
export class Analytics {
  private readonly api = inject(AdminOperationsApi);
  protected readonly session = inject(AdminSession);
  protected readonly date = shortDate;
  protected readonly days = signal(30);
  protected readonly report = rxResource({
    params: () => this.days(),
    stream: ({ params }) => this.api.analytics(params),
  });
  protected readonly demand = rxResource({
    params: () => this.days(),
    stream: ({ params }) => this.api.searchDemand(params),
  });
  protected readonly totals = computed(() =>
    this.report.hasValue() ? rows(this.report.value().totals) : [],
  );
  protected readonly top = computed(() =>
    this.report.hasValue() ? rows(this.report.value().top) : [],
  );
  protected readonly terms = computed(() =>
    this.demand.hasValue() ? rows(this.demand.value().items) : [],
  );
}
