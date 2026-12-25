import { Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { firstValueFrom } from 'rxjs';
import { AdminOperationsApi, DeliveryStatus } from '@api/admin/admin-operations.api';
import { AdminSession } from '@core/auth/admin-session';
import { CrtButton } from '@shared/ui/button';
import { CrtLoadState } from '@shared/ui/load-state';
import { CrtPagination } from '@shared/ui/pagination';
import { shortDate } from '../shared/common-fields';
import { BarRow, BarTable } from '../shared/bar-table';
import { adminOperation } from '../shared/operation';
import { AdminPageHeader } from '../shared/page-header';
import { DELIVERY } from './labels';

/** Email and SMS notices. Recipients, contents and codes are never read by this screen. */
@Component({
  selector: 'app-notifications',
  imports: [CrtButton, CrtLoadState, CrtPagination, BarTable, AdminPageHeader],
  template: `
    <app-admin-page-header heading="Correo y SMS" />
    <p class="note">«Enviado» significa que el proveedor lo aceptó, no que haya llegado.</p>
    <p class="error" role="alert">{{ op.error() }}</p>
    <p role="status">{{ op.notice() }}</p>
    <div class="filters">
      <label class="field">
        Canal
        <select #channelSelect (change)="choose(status(), channelSelect.value)">
          <option value="">Todos</option>
          <option value="EMAIL">Correo</option>
          <option value="SMS">SMS</option>
        </select>
      </label>
      <label class="field">
        Estado
        <select #statusSelect (change)="choose(statusSelect.value, channel())">
          <option value="">Todos</option>
          @for (option of statuses; track option[0]) {
            <option [value]="option[0]">{{ option[1] }}</option>
          }
        </select>
      </label>
    </div>

    @if (summary.error()) {
      <app-crt-load-state [resource]="summary" />
    } @else if (summary.hasValue()) {
      <app-bar-table caption="Avisos por estado" heading="Estado" [rows]="distribution()" />
    }

    @if (deliveries.isLoading() || deliveries.error()) {
      <app-crt-load-state [resource]="deliveries" />
    } @else if (deliveries.hasValue()) {
      <ul>
        @for (item of deliveries.value().items; track item.id) {
          <li>
            {{ date(item.created_at) }} · {{ item.channel === 'SMS' ? 'SMS' : 'Correo' }} ·
            {{ item.kind }} · {{ labels[item.status!] ?? item.status }} · intentos
            {{ item.attempts }}
            @if (session.has('delivery.manage') && retryable(item.status)) {
              <button
                appCrtButton
                variant="ghost"
                type="button"
                [disabled]="op.busy()"
                (click)="retry(item)"
              >
                Reintentar envío
              </button>
            }
          </li>
        } @empty {
          <li>No hay avisos.</li>
        }
      </ul>
      <app-crt-pagination
        [page]="page()"
        [hasNext]="deliveries.value().items?.length === 20"
        (go)="page.set($event)"
      />
    }
  `,
  styleUrl: '../shared/panel.scss',
})
export class Notifications {
  private readonly api = inject(AdminOperationsApi);
  protected readonly session = inject(AdminSession);
  protected readonly op = adminOperation();
  protected readonly labels = DELIVERY;
  protected readonly statuses = Object.entries(DELIVERY).slice(0, 7);
  protected readonly date = shortDate;

  protected readonly page = signal(1);
  protected readonly status = signal<DeliveryStatus | ''>('');
  protected readonly channel = signal<'EMAIL' | 'SMS' | ''>('');
  protected readonly deliveries = rxResource({
    params: () => ({ page: this.page(), status: this.status(), channel: this.channel() }),
    stream: ({ params }) => this.api.deliveries(params.page, params.status, params.channel),
  });
  protected readonly summary = rxResource({
    params: () => ({ channel: this.channel() }),
    stream: ({ params }) => this.api.deliverySummary(params.channel),
  });
  protected readonly distribution = computed<BarRow[]>(() =>
    this.summary.hasValue()
      ? (this.summary.value().items ?? []).map((item) => ({
          label: DELIVERY[item.status ?? ''] ?? String(item.status),
          value: item.count ?? 0,
        }))
      : [],
  );

  protected choose(status: string, channel: string): void {
    this.status.set(status as DeliveryStatus | '');
    this.channel.set(channel as 'EMAIL' | 'SMS' | '');
    this.page.set(1);
  }

  /** Only known failures: an uncertain or accepted notice could arrive twice. */
  protected retryable(status: unknown): boolean {
    return status === 'TEMPORARY' || status === 'PERMANENT';
  }

  protected async retry(item: { id?: string | null; version?: number | null }): Promise<void> {
    const { id, version } = item;
    if (!id || !version) return;
    await this.op.run({
      ask: {
        title: 'Reintentar envío',
        message: 'El servidor volverá a enviar este aviso al contacto de la compra.',
        action: 'Reintentar envío',
      },
      task: () => firstValueFrom(this.api.retryDelivery(id, version)),
      done: 'Reintento solicitado.',
      reload: () => {
        this.deliveries.reload();
        this.summary.reload();
      },
    });
  }
}
