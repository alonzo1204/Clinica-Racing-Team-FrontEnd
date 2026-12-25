import { Component, computed, inject, input } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { AdminRafflesApi, ClosingStep, Lifecycle } from '@api/admin/admin-raffles.api';
import { AdminSession } from '@core/auth/admin-session';
import { CrtButton } from '@shared/ui/button';
import { CrtLoadState } from '@shared/ui/load-state';
import { shortDate } from '../shared/common-fields';
import { adminOperation } from '../shared/operation';
import { RaffleHeader } from './raffle-header';

interface Action {
  key: Lifecycle;
  label: string;
  from: readonly string[];
  effect: string;
}

/** Mirrors the backend transitions only to offer them; the server decides. */
const ACTIONS: readonly Action[] = [
  {
    key: 'schedule',
    label: 'Programar',
    from: ['DRAFT'],
    effect: 'Queda programado. Debe estar publicado y completo.',
  },
  { key: 'open', label: 'Abrir venta', from: ['SCHEDULED'], effect: 'Se podrá comprar.' },
  { key: 'pause', label: 'Pausar venta', from: ['OPEN'], effect: 'Se detienen las compras.' },
  { key: 'resume', label: 'Reanudar venta', from: ['PAUSED'], effect: 'Vuelve a venderse.' },
  {
    key: 'close',
    label: 'Cerrar ventas',
    from: ['SCHEDULED', 'OPEN', 'PAUSED'],
    effect: 'No habrá más compras. No se puede reabrir.',
  },
  {
    key: 'cancel',
    label: 'Cancelar sorteo',
    from: ['DRAFT', 'SCHEDULED', 'OPEN', 'PAUSED'],
    effect: 'Se retira de la web y no se puede deshacer. Con compras, el servidor lo rechaza.',
  },
];

@Component({
  selector: 'app-raffle-state',
  imports: [ReactiveFormsModule, RouterLink, CrtButton, CrtLoadState, RaffleHeader],
  templateUrl: './state.html',
  styleUrl: '../shared/panel.scss',
})
export class RaffleStatePage {
  readonly id = input.required<string>();

  private readonly api = inject(AdminRafflesApi);
  protected readonly session = inject(AdminSession);
  private readonly fb = inject(FormBuilder).nonNullable;
  protected readonly op = adminOperation();
  protected readonly date = shortDate;

  protected readonly raffle = rxResource({
    params: () => this.id(),
    stream: ({ params }) => this.api.detail(params),
  });
  protected readonly closing = rxResource({
    params: () => (this.session.has('winner.manage') ? this.id() : undefined),
    stream: ({ params }) => this.api.closing(params),
  });
  protected readonly prizes = rxResource({
    params: () => (this.session.has('event.read') ? this.id() : undefined),
    stream: ({ params }) => this.api.prizes(params),
  });

  protected readonly actions = computed(() => {
    if (!this.session.has('event.manage') || !this.raffle.hasValue()) return [];
    const state = this.raffle.value().state;
    return ACTIONS.filter((action) => action.from.includes(state ?? ''));
  });
  protected readonly pendingRights = computed(() =>
    this.closing.hasValue()
      ? (this.closing.value().rights ?? []).filter((r) => (r.units ?? 0) > (r.emitted ?? 0))
      : [],
  );
  protected readonly activePrizes = computed(() =>
    this.prizes.hasValue() ? (this.prizes.value().items ?? []).filter((p) => p.active) : [],
  );

  protected readonly reason = this.fb.control('', [Validators.required, Validators.maxLength(500)]);
  protected readonly legacy = this.fb.group({
    purchaseId: ['', Validators.required],
    batchId: ['', Validators.required],
    quantity: [1, [Validators.required, Validators.min(1)]],
  });
  protected readonly external = this.fb.group({
    prizeId: ['', Validators.required],
    source: ['', [Validators.required, Validators.pattern(/^https:\/\/\S+$/)]],
    reference: ['', Validators.required],
    evidence: ['', Validators.required],
    occurredAt: ['', Validators.required],
  });

  protected async change(action: Action): Promise<void> {
    if (!this.raffle.hasValue()) return;
    const { name, version } = this.raffle.value();
    await this.op.run({
      ask: { title: action.label, message: `«${name}»: ${action.effect}`, action: action.label },
      task: () => firstValueFrom(this.api.lifecycle(this.id(), action.key, version ?? 0)),
      done: 'Estado actualizado.',
      reload: () => this.reload(),
    });
  }

  protected reconcile(): Promise<void> {
    return this.step('reconcile', 'Iniciar conciliación', 'Se revisan compras y boletos.');
  }

  protected freeze(): Promise<void> {
    return this.step(
      'freeze',
      'Congelar participantes',
      'Se fija la lista de boletos que participan. Después no cambia.',
    );
  }

  protected draw(): Promise<void> {
    return this.step(
      'draw',
      'Sortear ganador',
      'El servidor elige el ganador una sola vez. No se puede repetir ni cambiar.',
    );
  }

  protected async allocate(): Promise<void> {
    if (this.legacy.invalid) return this.legacy.markAllAsTouched();
    const { purchaseId, batchId, quantity } = this.legacy.getRawValue();
    await this.step('legacy', 'Asignar boletos', `Se asignan ${quantity} boletos a la compra.`, {
      purchaseId,
      batchId: batchId.trim(),
      quantity: Number(quantity),
    });
  }

  protected async register(): Promise<void> {
    if (this.external.invalid) return this.external.markAllAsTouched();
    const value = this.external.getRawValue();
    await this.step(
      'external',
      'Registrar resultado externo',
      'Queda como evidencia pendiente. No publica ningún ganador.',
      { ...value, occurredAt: new Date(value.occurredAt).toISOString() },
    );
  }

  protected async download(): Promise<void> {
    await this.op.run({
      task: async () => {
        const blob = await firstValueFrom(this.api.resultsCsv(this.id()));
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = 'resultados.csv';
        link.click();
        URL.revokeObjectURL(url);
      },
      done: 'Archivo descargado.',
    });
  }

  private async step(
    step: ClosingStep,
    label: string,
    effect: string,
    extra: object = {},
  ): Promise<void> {
    if (!this.closing.hasValue()) return;
    const reason = this.reason.value.trim();
    if (!reason) {
      this.reason.markAsTouched();
      this.op.error.set('Escribe el motivo: queda en la auditoría.');
      return;
    }
    const version = this.closing.value().version;
    const done = await this.op.run({
      ask: { title: label, message: effect, action: label },
      task: () => firstValueFrom(this.api.close(this.id(), step, { ...extra, version, reason })),
      done: 'El servidor registró la operación.',
      reload: () => this.reload(),
    });
    if (done) this.reason.reset();
  }

  private reload(): void {
    this.raffle.reload();
    this.closing.reload();
  }
}
