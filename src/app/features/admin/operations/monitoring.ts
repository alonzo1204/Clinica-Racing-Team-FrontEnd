import { Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { AdminOperationsApi } from '@api/admin/admin-operations.api';
import { AdminSession } from '@core/auth/admin-session';
import { CrtButton } from '@shared/ui/button';
import { CrtLoadState } from '@shared/ui/load-state';
import { CrtPagination } from '@shared/ui/pagination';
import { dateTime } from '@shared/util/format';
import { shortDate } from '../shared/common-fields';
import { adminOperation } from '../shared/operation';
import { AdminPageHeader } from '../shared/page-header';
import { DELIVERY, HEALTH } from './labels';

/** Read on demand: no polling. A provider is healthy only when the server says so. */
@Component({
  selector: 'app-monitoring',
  imports: [ReactiveFormsModule, CrtButton, CrtLoadState, CrtPagination, AdminPageHeader],
  templateUrl: './monitoring.html',
  styleUrl: '../shared/panel.scss',
})
export class Monitoring {
  private readonly api = inject(AdminOperationsApi);
  protected readonly session = inject(AdminSession);
  protected readonly op = adminOperation();
  protected readonly health = HEALTH;
  protected readonly delivery = DELIVERY;
  protected readonly date = shortDate;
  protected readonly reason = new FormControl('', { nonNullable: true });

  protected readonly overview = rxResource({ stream: () => this.api.overview() });
  protected readonly generated = computed(() =>
    this.overview.hasValue() ? dateTime(this.overview.value().generatedAt) : null,
  );
  protected readonly incidentPage = signal(1);
  protected readonly incidents = rxResource({
    params: () => this.incidentPage(),
    stream: ({ params }) => this.api.incidents(params),
  });
  protected readonly alerts = rxResource({ stream: () => this.api.alerts(1) });

  protected refresh(): void {
    this.overview.reload();
    this.incidents.reload();
    this.alerts.reload();
  }

  protected async act(
    incident: { id?: string | null; version?: number | null },
    action: 'acknowledge' | 'resolve',
  ): Promise<void> {
    const { id, version } = incident;
    const reason = this.reason.value.trim();
    if (!id || !version) return;
    if (reason.length < 3 || /[<>@]/.test(reason)) {
      this.op.error.set('Escribe un motivo de al menos 3 caracteres, sin < > ni @.');
      return;
    }
    const label = action === 'acknowledge' ? 'Reconocer incidente' : 'Cerrar incidente';
    await this.op.run({
      ask: {
        title: label,
        message: 'Queda en el historial. No repara la causa.',
        action: label,
      },
      task: () => firstValueFrom(this.api.incident(id, action, version, reason)),
      done: 'Incidente actualizado.',
      reload: () => this.incidents.reload(),
    });
  }
}
