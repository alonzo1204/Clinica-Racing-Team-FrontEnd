import { Component, computed, inject, input, signal } from '@angular/core';
import { rxResource, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import { firstValueFrom, map, startWith, switchMap } from 'rxjs';
import { AdminRafflesApi } from '@api/admin/admin-raffles.api';
import { AdminSession } from '@core/auth/admin-session';
import { CrtButton } from '@shared/ui/button';
import { CrtLoadState } from '@shared/ui/load-state';
import { shortDate } from '../shared/common-fields';
import { AdminFields } from '../shared/form/admin-fields';
import { Field, FormValues } from '../shared/form/fields';
import { buildForm, toBody } from '../shared/form/form-model';
import { adminOperation } from '../shared/operation';
import { Unsaved } from '../shared/unsaved-changes.guard';
import { RaffleHeader } from './raffle-header';

export const TERMS_FIELDS: readonly Field[] = [
  { kind: 'text', key: 'title', label: 'Título de las bases', max: 180, required: true },
  {
    kind: 'list',
    key: 'content',
    label: 'Apartados',
    itemLabel: 'apartado',
    max: 40,
    fields: [
      { kind: 'text', key: 'heading', label: 'Encabezado', max: 160, required: true },
      { kind: 'textarea', key: 'body', label: 'Texto', max: 4000, required: true },
    ],
  },
];

@Component({
  selector: 'app-raffle-terms',
  imports: [ReactiveFormsModule, CrtButton, CrtLoadState, AdminFields, RaffleHeader],
  template: `
    <app-raffle-header
      [id]="id()"
      heading="Bases y condiciones"
      [raffle]="raffle.hasValue() ? raffle.value() : null"
    />
    <p class="error" role="alert">{{ op.error() }}</p>
    <p role="status">{{ op.notice() }}</p>

    @if (terms.isLoading() || terms.error()) {
      <app-crt-load-state [resource]="terms" />
    } @else if (terms.hasValue()) {
      <ul>
        @for (revision of terms.value().items; track revision.id) {
          <li>
            <strong>{{ revision.title }}</strong> ·
            {{ revision.status === 'PUBLISHED' ? 'Publicadas' : 'Borrador' }} ·
            {{ date(revision.createdAt) }}
            @if (editable() && revision.status === 'DRAFT') {
              <button
                appCrtButton
                variant="ghost"
                type="button"
                [disabled]="op.busy()"
                (click)="publish(revision)"
              >
                Publicar revisión
              </button>
            }
          </li>
        } @empty {
          <li>Aún no hay bases.</li>
        }
      </ul>
    }

    @if (editable()) {
      <h2>Nueva revisión</h2>
      <form [formGroup]="form()" (ngSubmit)="save()" novalidate>
        <app-admin-fields
          [fields]="fields"
          [form]="form()"
          [root]="current()"
          [submitted]="submitted()"
        />
        <div class="actions">
          <button appCrtButton type="submit" [loading]="op.busy()">Guardar revisión</button>
        </div>
      </form>
    } @else {
      <p class="note">Las bases solo se cambian con el sorteo en borrador y sin publicar.</p>
    }
  `,
  styleUrl: '../shared/panel.scss',
})
export class RaffleTermsPage implements Unsaved {
  readonly id = input.required<string>();

  private readonly api = inject(AdminRafflesApi);
  private readonly session = inject(AdminSession);
  protected readonly op = adminOperation();
  protected readonly fields = TERMS_FIELDS;
  protected readonly date = shortDate;

  protected readonly raffle = rxResource({
    params: () => this.id(),
    stream: ({ params }) => this.api.detail(params),
  });
  protected readonly terms = rxResource({
    params: () => this.id(),
    stream: ({ params }) => this.api.terms(params),
  });
  protected readonly editable = computed(() => {
    const event = this.raffle.hasValue() ? this.raffle.value() : null;
    return this.session.has('event.manage') && event?.state === 'DRAFT' && !event.published;
  });

  protected readonly submitted = signal(false);
  protected readonly form = signal<FormGroup>(buildForm(TERMS_FIELDS, {}));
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

  protected async save(): Promise<void> {
    this.submitted.set(true);
    const form = this.form();
    const raw = form.getRawValue() as FormValues;
    const body = toBody(this.fields, raw, { editing: false, root: raw });
    if (form.invalid || !(body['content'] as unknown[])?.length || !this.terms.hasValue()) {
      form.markAllAsTouched();
      this.op.error.set('Completa el título y al menos un apartado.');
      return;
    }
    const eventVersion = this.terms.value().eventVersion;
    const saved = await this.op.run({
      task: () => firstValueFrom(this.api.addTerms(this.id(), { ...body, eventVersion })),
      done: 'Revisión guardada como borrador.',
      reload: () => this.terms.reload(),
    });
    if (saved) {
      this.submitted.set(false);
      this.form.set(buildForm(this.fields, {}));
    }
  }

  protected async publish(revision: { id?: string | null; title?: string | null }): Promise<void> {
    const { id } = revision;
    if (!this.terms.hasValue() || !id) return;
    const eventVersion = this.terms.value().eventVersion;
    await this.op.run({
      ask: {
        title: 'Publicar bases',
        message: `«${revision.title}» será la versión que acepten los compradores.`,
        action: 'Publicar bases',
      },
      task: () => firstValueFrom(this.api.publishTerms(this.id(), id, eventVersion ?? 0)),
      done: 'Bases publicadas.',
      reload: () => this.terms.reload(),
    });
  }
}
