import { Component, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { AdminFinanceApi, CaseAction, CaseStatus } from '@api/admin/admin-finance.api';
import { AdminSession } from '@core/auth/admin-session';
import { CrtButton } from '@shared/ui/button';
import { CrtLoadState } from '@shared/ui/load-state';
import { CrtPagination } from '@shared/ui/pagination';
import { shortDate } from '../shared/common-fields';
import { adminOperation } from '../shared/operation';
import { AdminPageHeader } from '../shared/page-header';
import { CLASSIFICATION } from './labels';

type Choice = readonly [CaseAction, string];

const CLAIM: readonly Choice[] = [['CLAIM', 'Tomar el caso']];
/** Only the assignee can resolve; releasing works only if the assignee was deactivated. */
const ACTIONS: readonly Choice[] = [
  ['DISMISS_DUPLICATE', 'Descartar como duplicado'],
  ['NO_MATCH_CONFIRMED', 'Confirmar sin coincidencia'],
  ['ESCALATED_FOR_REFUND', 'Derivar para devolución'],
  ['RELEASE', 'Liberar (revisor desactivado)'],
];

@Component({
  selector: 'app-finance-cases',
  imports: [RouterLink, CrtButton, CrtLoadState, CrtPagination, AdminPageHeader],
  template: `
    <app-admin-page-header heading="Excepciones">
      <a routerLink="/admin/finanzas">Finanzas</a>
    </app-admin-page-header>
    <p class="note">Documentar un caso no mueve dinero ni emite boletos.</p>
    <p class="error" role="alert">{{ op.error() }}</p>
    <p role="status">{{ op.notice() }}</p>
    <label class="field">
      Estado
      <select #state (change)="choose(state.value)">
        <option value="">Todos</option>
        <option value="OPEN" selected>Abiertos</option>
        <option value="REVIEWING">En revisión</option>
        <option value="RESOLVED">Resueltos</option>
      </select>
    </label>

    @if (cases.isLoading() || cases.error()) {
      <app-crt-load-state [resource]="cases" />
    } @else if (cases.hasValue()) {
      <ul>
        @for (item of cases.value().items; track item.id) {
          <li>
            <strong>{{ reason(item.reason) }}</strong> · {{ date(item.detected_at) }} ·
            {{ item.status === 'RESOLVED' ? 'Resuelto' : 'Pendiente' }}
            @if (item.purchase_id) {
              · <a [routerLink]="['/admin/finanzas/pagos', item.purchase_id]">Ver compra</a>
            }
            @if (item.status !== 'RESOLVED' && session.has('payment.reconcile')) {
              <div class="actions">
                @for (action of actionsFor(item.status); track action[0]) {
                  <button
                    appCrtButton
                    variant="ghost"
                    type="button"
                    [disabled]="op.busy()"
                    (click)="resolve(item, action[0], action[1])"
                  >
                    {{ action[1] }}
                  </button>
                }
              </div>
            }
          </li>
        } @empty {
          <li>No hay casos.</li>
        }
      </ul>
      <app-crt-pagination
        [page]="page()"
        [hasNext]="cases.value().items?.length === 20"
        (go)="page.set($event)"
      />
    }
  `,
  styleUrl: '../shared/panel.scss',
})
export class FinanceCases {
  private readonly api = inject(AdminFinanceApi);
  protected readonly session = inject(AdminSession);
  protected readonly op = adminOperation();
  protected readonly date = shortDate;
  protected readonly page = signal(1);
  protected readonly status = signal<CaseStatus | ''>('OPEN');
  protected readonly cases = rxResource({
    params: () => ({ page: this.page(), status: this.status() }),
    stream: ({ params }) => this.api.cases(params.page, params.status),
  });

  protected actionsFor(status: unknown): readonly Choice[] {
    return status === 'OPEN' ? CLAIM : ACTIONS;
  }

  protected reason(value: unknown): string {
    return CLASSIFICATION[value as keyof typeof CLASSIFICATION] ?? String(value);
  }

  protected choose(status: string): void {
    this.status.set(status as CaseStatus | '');
    this.page.set(1);
  }

  protected async resolve(
    item: { id?: string | null; version?: number | null },
    action: CaseAction,
    label: string,
  ): Promise<void> {
    const { id, version } = item;
    if (!id || !version) return;
    await this.op.run({
      ask: { title: label, message: 'Queda registrado en la auditoría.', action: label },
      task: () => firstValueFrom(this.api.resolveCase(id, version, action)),
      done: 'Caso actualizado.',
      reload: () => this.cases.reload(),
    });
  }
}
