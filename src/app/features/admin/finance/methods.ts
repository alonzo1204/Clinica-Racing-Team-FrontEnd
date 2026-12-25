import { Component, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { firstValueFrom, map } from 'rxjs';
import { AdminFinanceApi } from '@api/admin/admin-finance.api';
import { AdminRafflesApi } from '@api/admin/admin-raffles.api';
import { AdminSession } from '@core/auth/admin-session';
import { CrtButton } from '@shared/ui/button';
import { CrtLoadState } from '@shared/ui/load-state';
import { text } from '../shared/common-fields';
import { adminOperation } from '../shared/operation';
import { AdminPageHeader } from '../shared/page-header';
import { CHANNELS } from './labels';

interface Method {
  id?: string | null;
  version?: number | null;
  active?: boolean | null;
  name?: string | null;
  type?: string | null;
  currency?: string | null;
  holder?: string | null;
  destination?: string | null;
  instructions?: string | null;
}

/** Destinations come only from the backend. No bank credentials are ever asked or stored. */
@Component({
  selector: 'app-finance-methods',
  imports: [ReactiveFormsModule, RouterLink, CrtButton, CrtLoadState, AdminPageHeader],
  templateUrl: './methods.html',
  styleUrl: '../shared/panel.scss',
})
export class FinanceMethods {
  private readonly api = inject(AdminFinanceApi);
  private readonly raffleApi = inject(AdminRafflesApi);
  protected readonly session = inject(AdminSession);
  private readonly fb = inject(FormBuilder).nonNullable;
  protected readonly op = adminOperation();
  protected readonly channels = CHANNELS;
  protected readonly name = text;

  protected readonly methods = rxResource({ stream: () => this.api.methods(1) });
  protected readonly editing = signal<Method | null>(null);
  protected readonly form = this.fb.group({
    name: ['', Validators.required],
    type: ['YAPE', Validators.required],
    currency: ['PEN', [Validators.required, Validators.pattern(/^[A-Z]{3}$/)]],
    holder: ['', Validators.required],
    destination: ['', Validators.required],
    instructions: ['', Validators.required],
  });

  private readonly canConfigure = () =>
    this.session.has('payment.method.manage') && this.session.has('event.read');
  protected readonly raffles = rxResource({
    params: () => (this.canConfigure() ? true : undefined),
    stream: () =>
      this.raffleApi.raffles
        .list({ page: 1, pageSize: 50, filters: { state: 'DRAFT' } })
        .pipe(map((result) => result.items)),
  });
  protected readonly raffleId = signal('');
  protected readonly config = rxResource({
    params: () => this.raffleId() || undefined,
    stream: ({ params }) => this.api.raffleMethods(params),
  });
  protected readonly chosen = signal<readonly string[]>([]);
  protected readonly policy = this.fb.group({
    minUnits: [1, [Validators.required, Validators.min(1)]],
    maxUnits: [5, [Validators.required, Validators.min(1)]],
    durationMinutes: [30, [Validators.required, Validators.min(1)]],
    activeLimit: [1, [Validators.required, Validators.min(1)]],
    requirePhone: [false],
    requireDocument: [false],
  });

  protected edit(method: Method): void {
    this.editing.set(method);
    this.form.patchValue({
      name: method.name ?? '',
      type: method.type ?? 'YAPE',
      currency: method.currency ?? '',
      holder: method.holder ?? '',
      destination: method.destination ?? '',
      instructions: method.instructions ?? '',
    });
  }

  protected cancel(): void {
    this.editing.set(null);
    this.form.reset();
  }

  protected async save(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.op.error.set('Completa todos los campos.');
      return;
    }
    const value = this.form.getRawValue();
    const current = this.editing();
    const saved = await this.op.run({
      ask: {
        title: 'Guardar método de pago',
        message: `Los compradores pagarán a «${value.destination}» (${value.holder}). Compruébalo dos veces.`,
        action: 'Guardar método',
      },
      task: () =>
        firstValueFrom(
          current?.id
            ? this.api.updateMethod(current.id, { ...value, version: current.version })
            : this.api.createMethod(value),
        ),
      done: current ? 'Método actualizado.' : 'Método creado, desactivado.',
      reload: () => this.methods.reload(),
    });
    if (saved) this.cancel();
  }

  protected async toggle(method: Method): Promise<void> {
    const { id, version, active } = method;
    if (!id || !version) return;
    const action = active ? 'Desactivar' : 'Activar';
    await this.op.run({
      ask: { title: `${action} método`, message: `«${method.name}».`, action },
      task: () => firstValueFrom(this.api.toggleMethod(id, version, !active)),
      done: 'Método actualizado.',
      reload: () => this.methods.reload(),
    });
  }

  protected pick(raffle: string): void {
    this.raffleId.set(raffle);
    this.chosen.set([]);
    this.policy.reset();
  }

  /** Shows what is stored before anything is replaced. */
  protected loadStored(): void {
    if (!this.config.hasValue()) return;
    const { methodIds, policy } = this.config.value();
    this.chosen.set((methodIds ?? []).filter((id): id is string => !!id));
    if (!policy) return;
    this.policy.patchValue({
      minUnits: policy.minUnits ?? 1,
      maxUnits: policy.maxUnits ?? 1,
      durationMinutes: policy.durationMinutes ?? 30,
      activeLimit: policy.activeLimit ?? 1,
      requirePhone: !!policy.requirePhone,
      requireDocument: !!policy.requireDocument,
    });
  }

  protected toggleChoice(id: string, checked: boolean): void {
    this.chosen.update((list) =>
      checked ? [...list, id] : list.filter((current) => current !== id),
    );
  }

  protected async configure(): Promise<void> {
    const value = this.policy.getRawValue();
    if (!this.config.hasValue() || this.policy.invalid || !this.chosen().length) {
      this.op.error.set('Elige al menos un método y completa los límites.');
      return;
    }
    if (value.minUnits > value.maxUnits) {
      this.op.error.set('El mínimo no puede superar al máximo.');
      return;
    }
    const eventVersion = this.config.value().eventVersion;
    await this.op.run({
      ask: {
        title: 'Configurar compra en línea',
        message: 'El backend solo lo admite antes de la primera compra del sorteo.',
        action: 'Guardar configuración',
      },
      task: () =>
        firstValueFrom(
          this.api.saveRaffleMethods(this.raffleId(), {
            ...value,
            expiryPolicy: 'RELEASE_UNPAID',
            methodIds: this.chosen(),
            eventVersion,
          }),
        ),
      done: 'Configuración guardada.',
      reload: () => this.config.reload(),
    });
  }
}
