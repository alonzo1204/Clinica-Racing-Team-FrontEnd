import { Component, computed, inject, input, linkedSignal, signal } from '@angular/core';
import { rxResource, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import { firstValueFrom, map, startWith, switchMap } from 'rxjs';
import { AdminRafflesApi } from '@api/admin/admin-raffles.api';
import { AdminSession } from '@core/auth/admin-session';
import { CrtButton } from '@shared/ui/button';
import { CrtLoadState } from '@shared/ui/load-state';
import { money } from '@shared/util/format';
import { AdminFields } from '../shared/form/admin-fields';
import { Field, FormValues } from '../shared/form/fields';
import { buildForm, toBody } from '../shared/form/form-model';
import { adminOperation } from '../shared/operation';
import { Unsaved } from '../shared/unsaved-changes.guard';
import { RaffleHeader } from './raffle-header';

export const PRIZE_FIELDS: readonly Field[] = [
  { kind: 'text', key: 'name', label: 'Nombre', max: 150, required: true },
  { kind: 'textarea', key: 'description', label: 'Descripción', max: 3000, required: true },
  {
    kind: 'textarea',
    key: 'deliveryConditions',
    label: 'Condiciones de entrega',
    max: 2000,
    required: true,
  },
  {
    kind: 'number',
    key: 'position',
    label: 'Orden (1 es el principal)',
    min: 1,
    max: 2147483647,
    integer: true,
    required: true,
  },
  { kind: 'money', key: 'referenceValue', label: 'Valor referencial', nullable: true },
  {
    kind: 'text',
    key: 'currency',
    label: 'Moneda del valor (ISO)',
    max: 3,
    nullable: true,
    pattern: /^[A-Z]{3}$/,
  },
  {
    kind: 'images',
    key: 'images',
    label: 'Imágenes',
    purposes: ['prize'],
    slots: [
      { value: 'primary', label: 'Principal', single: true },
      { value: 'additional', label: 'Adicional' },
    ],
  },
];

@Component({
  selector: 'app-raffle-prizes',
  imports: [ReactiveFormsModule, CrtButton, CrtLoadState, AdminFields, RaffleHeader],
  template: `
    <app-raffle-header
      [id]="id()"
      heading="Premios"
      [raffle]="raffle.hasValue() ? raffle.value() : null"
    />
    <p class="error" role="alert">{{ op.error() }}</p>
    <p role="status">{{ op.notice() }}</p>

    @if (prizes.isLoading() || prizes.error()) {
      <app-crt-load-state [resource]="prizes" />
    } @else if (prizes.hasValue()) {
      <ul>
        @for (prize of prizes.value().items; track prize.id) {
          <li>
            <strong>{{ prize.position }}. {{ prize.name }}</strong>
            @if (value(prize); as label) {
              · {{ label }}
            }
            @if (!prize.active) {
              · Archivado
            }
            @if (editable() && prize.active) {
              <button appCrtButton variant="ghost" type="button" (click)="edit(prize)">
                Editar
              </button>
              <button
                appCrtButton
                variant="ghost"
                type="button"
                [disabled]="op.busy()"
                (click)="archive(prize)"
              >
                Archivar
              </button>
            }
          </li>
        } @empty {
          <li>Aún no hay premios.</li>
        }
      </ul>
    }

    @if (editable()) {
      <h2>{{ selected() ? 'Editar premio' : 'Nuevo premio' }}</h2>
      <form [formGroup]="form()" (ngSubmit)="save()" novalidate>
        <app-admin-fields
          [fields]="fields"
          [form]="form()"
          [root]="current()"
          [initial]="selected() ?? {}"
          [editing]="!!selected()"
          [submitted]="submitted()"
        />
        <div class="actions">
          <button appCrtButton type="submit" [loading]="op.busy()">
            {{ selected() ? 'Guardar premio' : 'Añadir premio' }}
          </button>
          @if (selected()) {
            <button appCrtButton variant="secondary" type="button" (click)="selected.set(null)">
              Cancelar
            </button>
          }
        </div>
      </form>
    } @else {
      <p class="note">Los premios solo se cambian con el sorteo en borrador y sin publicar.</p>
    }
  `,
  styleUrl: '../shared/panel.scss',
})
export class RafflePrizes implements Unsaved {
  readonly id = input.required<string>();

  private readonly api = inject(AdminRafflesApi);
  private readonly session = inject(AdminSession);
  protected readonly op = adminOperation();
  protected readonly fields = PRIZE_FIELDS;

  protected readonly raffle = rxResource({
    params: () => this.id(),
    stream: ({ params }) => this.api.detail(params),
  });
  protected readonly prizes = rxResource({
    params: () => this.id(),
    stream: ({ params }) => this.api.prizes(params),
  });
  protected readonly editable = computed(() => {
    const event = this.raffle.hasValue() ? this.raffle.value() : null;
    return this.session.has('event.manage') && event?.state === 'DRAFT' && !event.published;
  });

  protected readonly selected = signal<(FormValues & { id: string; version: number }) | null>(null);
  protected readonly submitted = signal(false);
  protected readonly form = linkedSignal<FormGroup>(() =>
    buildForm(this.fields, this.selected() ?? {}),
  );
  protected readonly current = toSignal(
    toObservable(this.form).pipe(
      switchMap((form) =>
        form.valueChanges.pipe(
          startWith(null),
          map(() => form.getRawValue() as FormValues),
        ),
      ),
    ),
    { initialValue: {} as FormValues },
  );

  hasUnsavedChanges(): boolean {
    return this.editable() && this.form().dirty;
  }

  protected value(prize: { referenceValue?: unknown; currency?: unknown }): string | null {
    return money(prize.referenceValue, prize.currency);
  }

  protected edit(prize: object): void {
    this.submitted.set(false);
    this.selected.set({ ...(prize as FormValues & { id: string; version: number }) });
  }

  protected async save(): Promise<void> {
    this.submitted.set(true);
    const form = this.form();
    const raw = form.getRawValue() as FormValues;
    const prize = this.selected();
    const body = toBody(this.fields, raw, { editing: !!prize, root: raw });
    if (form.invalid || !this.prizes.hasValue()) {
      form.markAllAsTouched();
      this.op.error.set('Revisa los campos marcados.');
      return;
    }
    if (!body['referenceValue'] !== !body['currency']) {
      this.op.error.set('El valor referencial y su moneda van juntos.');
      return;
    }
    const eventVersion = this.prizes.value().eventVersion;
    const saved = await this.op.run({
      task: () =>
        firstValueFrom(
          prize
            ? this.api.editPrize(this.id(), prize.id, {
                ...body,
                version: prize.version,
                eventVersion,
              })
            : this.api.addPrize(this.id(), { ...body, eventVersion }),
        ),
      done: 'Premio guardado.',
      reload: () => this.prizes.reload(),
    });
    if (saved) {
      form.markAsPristine();
      this.submitted.set(false);
      this.selected.set(null);
      this.form.set(buildForm(this.fields, {}));
    }
  }

  protected async archive(prize: {
    id?: string | null;
    version?: number | null;
    name?: string | null;
  }): Promise<void> {
    const { id, version } = prize;
    if (!this.prizes.hasValue() || !id || !version) return;
    const eventVersion = this.prizes.value().eventVersion;
    await this.op.run({
      ask: {
        title: 'Archivar premio',
        message: `«${prize.name}» dejará de formar parte del sorteo.`,
        action: 'Archivar premio',
      },
      task: () => firstValueFrom(this.api.archivePrize(this.id(), id, version, eventVersion ?? 0)),
      done: 'Premio archivado.',
      reload: () => this.prizes.reload(),
    });
  }
}
