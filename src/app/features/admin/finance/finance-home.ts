import { Component, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { map } from 'rxjs';
import { AdminFinanceApi } from '@api/admin/admin-finance.api';
import { AdminRafflesApi } from '@api/admin/admin-raffles.api';
import { AdminSession } from '@core/auth/admin-session';
import { CrtLoadState } from '@shared/ui/load-state';
import { money } from '@shared/util/format';
import { text } from '../shared/common-fields';
import { AdminPageHeader } from '../shared/page-header';

/** Only figures the server reports, per raffle and per currency: nothing is added up here. */
@Component({
  selector: 'app-finance-home',
  imports: [RouterLink, CrtLoadState, AdminPageHeader],
  template: `
    <app-admin-page-header heading="Finanzas" />
    <nav aria-label="Secciones de finanzas">
      <ul class="actions">
        @if (session.has('purchase.read')) {
          <li><a routerLink="pagos">Bandeja de pagos</a></li>
        }
        @if (session.has('finance.read') || session.has('payment.verify')) {
          <li><a routerLink="movimientos">Movimientos</a></li>
        }
        @if (session.has('finance.read')) {
          <li><a routerLink="excepciones">Excepciones</a></li>
        }
        @if (session.has('finance.read') || session.has('payment.evidence.read')) {
          <li><a routerLink="conciliacion">Conciliación y OCR</a></li>
        }
        @if (session.has('payment.method.read')) {
          <li><a routerLink="metodos">Métodos de pago</a></li>
        }
      </ul>
    </nav>

    @if (session.has('finance.read')) {
      <section aria-labelledby="providers">
        <h2 id="providers">Integraciones de pago</h2>
        @if (providers.isLoading() || providers.error()) {
          <app-crt-load-state [resource]="providers" />
        } @else if (providers.hasValue()) {
          <ul>
            @for (provider of providers.value(); track provider.code) {
              <li>
                {{ provider.code }}:
                {{ provider.status === 'STANDBY' ? 'En espera (no conectado)' : provider.status }}
              </li>
            } @empty {
              <li>No hay proveedores informados.</li>
            }
          </ul>
        }
      </section>

      @if (session.has('event.read')) {
        <section aria-labelledby="summary">
          <h2 id="summary">Resumen por sorteo</h2>
          <label class="field">
            Sorteo
            <select #raffle (change)="selected.set(raffle.value)">
              <option value="">Elige un sorteo</option>
              @if (raffles.hasValue()) {
                @for (item of raffles.value(); track item.id) {
                  <option [value]="item.id">{{ name(item['name']) }}</option>
                }
              }
            </select>
          </label>
          @if (summary.isLoading() || summary.error()) {
            <app-crt-load-state [resource]="summary" />
          } @else if (summary.hasValue()) {
            @let data = summary.value();
            <dl class="figures">
              @for (amount of amounts(data.confirmedAmounts); track amount.currency) {
                <div>
                  <dt>Aprobado en {{ amount.currency }}</dt>
                  <dd>{{ amount.label }}</dd>
                </div>
              }
              <div>
                <dt>Pagos aprobados</dt>
                <dd>{{ data.acceptedPayments }}</dd>
              </div>
              <div>
                <dt>Comprobantes pendientes</dt>
                <dd>{{ data.pendingPayments }}</dd>
              </div>
              <div>
                <dt>Excepciones abiertas</dt>
                <dd>{{ data.exceptions }}</dd>
              </div>
              <div>
                <dt>Sin conciliar</dt>
                <dd>{{ data.unreconciled }}</dd>
              </div>
              <div>
                <dt>Duplicados</dt>
                <dd>{{ data.duplicates }}</dd>
              </div>
            </dl>
          }
        </section>
      }
    }
  `,
  styleUrl: '../shared/panel.scss',
})
export class FinanceHome {
  private readonly api = inject(AdminFinanceApi);
  private readonly raffleApi = inject(AdminRafflesApi);
  protected readonly session = inject(AdminSession);
  protected readonly name = text;
  protected readonly selected = signal('');

  protected readonly providers = rxResource({
    params: () => (this.session.has('finance.read') ? true : undefined),
    stream: () => this.api.providers(),
  });
  protected readonly raffles = rxResource({
    params: () =>
      this.session.has('finance.read') && this.session.has('event.read') ? true : undefined,
    stream: () =>
      this.raffleApi.raffles.list({ page: 1, pageSize: 50 }).pipe(map((result) => result.items)),
  });
  protected readonly summary = rxResource({
    params: () => this.selected() || undefined,
    stream: ({ params }) => this.api.summary(params),
  });

  protected amounts(value: unknown) {
    return Object.entries((value ?? {}) as Record<string, string>).map(([currency, amount]) => ({
      currency,
      label: money(amount, currency) ?? `${amount} ${currency}`,
    }));
  }
}
