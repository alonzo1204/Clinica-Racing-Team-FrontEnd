import { Component, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import {
  AdminOperationsApi,
  Automation,
  Job,
  JobStatus,
  Run,
} from '@api/admin/admin-operations.api';
import { AdminSession } from '@core/auth/admin-session';
import { CrtButton } from '@shared/ui/button';
import { CrtLoadState } from '@shared/ui/load-state';
import { CrtPagination } from '@shared/ui/pagination';
import { shortDate } from '../shared/common-fields';
import { adminMessage } from '../shared/errors';
import { adminOperation } from '../shared/operation';
import { AdminPageHeader } from '../shared/page-header';
import { JOB } from './labels';

@Component({
  selector: 'app-automation',
  imports: [ReactiveFormsModule, CrtButton, CrtLoadState, CrtPagination, AdminPageHeader],
  templateUrl: './automation.html',
  styleUrl: '../shared/panel.scss',
})
export class AutomationCenter {
  private readonly api = inject(AdminOperationsApi);
  protected readonly session = inject(AdminSession);
  protected readonly op = adminOperation();
  protected readonly labels = JOB;
  protected readonly statuses = Object.entries(JOB).slice(0, 7);
  protected readonly date = shortDate;
  protected readonly reason = new FormControl('', { nonNullable: true });

  protected readonly page = signal(1);
  protected readonly status = signal<JobStatus | ''>('');
  protected readonly code = signal('');
  protected readonly automations = rxResource({ stream: () => this.api.automations() });
  protected readonly jobs = rxResource({
    params: () => ({ page: this.page(), status: this.status(), code: this.code() }),
    stream: ({ params }) => this.api.jobs(params.page, params.status, params.code),
  });
  protected readonly runs = signal<{ id: string; items: Run[]; error: string } | null>(null);

  protected chooseStatus(status: string): void {
    this.status.set(status as JobStatus | '');
    this.page.set(1);
  }

  protected chooseCode(code: string): void {
    this.code.set(code);
    this.page.set(1);
  }

  /** Jobs of unknown or sensitive processes are never repeated from here. */
  protected retryable(job: Job): boolean {
    const process = this.automations.hasValue()
      ? this.automations.value().find((item) => item.code === job.code)
      : undefined;
    return !!process && !process.sensitive && ['FAILED', 'CANCELLED'].includes(job.status);
  }

  protected cancellable(job: Job): boolean {
    return ['PENDING', 'RETRY', 'RUNNING'].includes(job.status);
  }

  protected async toggle(item: Automation): Promise<void> {
    const label = item.paused ? 'Reanudar' : 'Pausar';
    await this.command(label, `Proceso «${item.code}».`, (reason) =>
      this.api.pause(item.code, item.version, reason, item.paused),
    );
  }

  protected async runNow(item: Automation): Promise<void> {
    await this.command(
      'Ejecutar ahora',
      `Se creará una ejecución real de «${item.code}» en el servidor.`,
      (reason) => this.api.run(item.code, item.version, reason),
    );
  }

  protected async jobAction(job: Job, action: 'retry' | 'cancel'): Promise<void> {
    const label = action === 'retry' ? 'Reintentar' : 'Cancelar ejecución';
    const effect =
      action === 'retry'
        ? `Se creará una ejecución nueva de «${job.code}». Sus efectos pueden repetirse.`
        : `Se pedirá detener «${job.code}». Lo ya hecho no se deshace.`;
    await this.command(label, effect, (reason) =>
      this.api.jobCommand(job.id, action, job.version, reason),
    );
  }

  protected async history(job: Job): Promise<void> {
    try {
      const items = await firstValueFrom(this.api.runs(job.id));
      this.runs.set({ id: job.id, items, error: '' });
    } catch (error) {
      this.runs.set({ id: job.id, items: [], error: adminMessage(error) });
    }
  }

  private async command(
    label: string,
    message: string,
    send: (reason: string) => ReturnType<AdminOperationsApi['pause']>,
  ): Promise<void> {
    const reason = this.reason.value.trim();
    if (reason.length < 3 || /[<>@]/.test(reason)) {
      this.op.error.set('Escribe un motivo de al menos 3 caracteres, sin < > ni @.');
      return;
    }
    const done = await this.op.run({
      ask: { title: label, message, action: label },
      task: () => firstValueFrom(send(reason)),
      done: 'El servidor registró la orden.',
      reload: () => {
        this.automations.reload();
        this.jobs.reload();
      },
    });
    if (done) this.reason.reset();
  }
}
