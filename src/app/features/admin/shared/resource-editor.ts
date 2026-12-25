import {
  Component,
  computed,
  inject,
  Injector,
  input,
  linkedSignal,
  runInInjectionContext,
  signal,
} from '@angular/core';
import { rxResource, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { firstValueFrom, map, Observable, of, startWith, switchMap } from 'rxjs';
import { AdminRecord } from '@api/admin/admin.models';
import { AdminSession } from '@core/auth/admin-session';
import { toApiError } from '@core/http/api-error';
import { CrtButton } from '@shared/ui/button';
import { CrtErrorState } from '@shared/ui/error-state';
import { Confirm } from '@layouts/admin-layout/confirm';
import { AdminContentPreview } from './content-preview';
import { adminMessage } from './errors';
import { AdminFields } from './form/admin-fields';
import { FormValues } from './form/fields';
import { buildForm, syncVisibility, toBody } from './form/form-model';
import { AdminPageHeader } from './page-header';
import { Resource } from './resource';
import { AdminStatusBadge } from './status-badge';
import { Unsaved } from './unsaved-changes.guard';

type Action = 'publish' | 'unpublish' | 'archive';

/**
 * Create and edit of one record. Nothing is shown as saved until the server confirms it, and
 * mutations are never repeated automatically.
 */
@Component({
  selector: 'app-admin-resource-editor',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    CrtButton,
    CrtErrorState,
    AdminFields,
    AdminPageHeader,
    AdminStatusBadge,
    AdminContentPreview,
  ],
  host: { '(window:beforeunload)': 'warn($event)' },
  templateUrl: './resource-editor.html',
  styleUrl: './resource-editor.scss',
})
export class ResourceEditor implements Unsaved {
  readonly resource = input.required<Resource>();
  /** Route parameter; absent while creating. */
  readonly id = input<string>();

  private readonly router = inject(Router);
  private readonly injector = inject(Injector);
  private readonly session = inject(AdminSession);
  private readonly confirm = inject(Confirm);

  private readonly endpoint = computed(() =>
    runInInjectionContext(this.injector, () => this.resource().endpoint()),
  );
  protected readonly canManage = computed(() => this.session.has(this.resource().manage));

  private readonly loaded = rxResource({
    params: () => ({ endpoint: this.endpoint(), id: this.id() }),
    stream: ({ params }): Observable<AdminRecord | null> =>
      params.id || this.resource().singleton ? params.endpoint.get(params.id ?? '') : of(null),
  });
  protected readonly loading = this.loaded.isLoading;
  protected readonly loadError = computed(() => this.loaded.error() && this.loaded.error());

  /** The stored version of the record; replaced by each confirmed operation. */
  protected readonly record = linkedSignal<AdminRecord | null>(() =>
    this.loaded.hasValue() ? this.loaded.value() : null,
  );
  protected readonly ready = computed(() => {
    if (this.resource().singleton) return !!this.record();
    return !this.id() || this.record()?.id === this.id();
  });
  protected readonly archived = computed(
    () => !!this.record()?.archivedAt || this.record()?.status === 'ARCHIVED',
  );
  protected readonly readOnly = computed(() => !this.canManage() || this.archived());

  protected readonly frozen = computed(() => {
    const record = this.record();
    return (record && this.resource().frozen?.(record)) || [];
  });
  protected readonly links = computed(() => {
    const record = this.record();
    return (record && this.resource().links?.(record)) || [];
  });

  protected readonly form = linkedSignal<FormGroup>(() => {
    const form = buildForm(this.resource().fields, this.record());
    syncVisibility(this.resource().fields, form, form.getRawValue(), this.frozen());
    if (this.readOnly()) form.disable();
    return form;
  });

  /** Raw value of the whole form; also keeps hidden fields disabled. */
  protected readonly value = toSignal(
    toObservable(this.form).pipe(
      switchMap((form) =>
        form.valueChanges.pipe(
          startWith(null),
          map(() => {
            const raw = form.getRawValue() as FormValues;
            if (!form.disabled) syncVisibility(this.resource().fields, form, raw, this.frozen());
            return raw;
          }),
        ),
      ),
    ),
    { initialValue: {} as FormValues },
  );

  protected readonly busy = signal(false);
  protected readonly submitted = signal(false);
  protected readonly error = signal('');
  protected readonly notice = signal('');
  protected readonly conflict = signal(false);

  hasUnsavedChanges(): boolean {
    return this.form().dirty && !this.readOnly();
  }

  protected warn(event: BeforeUnloadEvent): void {
    if (this.hasUnsavedChanges()) event.preventDefault();
  }

  protected async save(): Promise<void> {
    if (this.busy() || this.readOnly()) return;
    this.submitted.set(true);
    this.notice.set('');
    const form = this.form();
    const raw = form.getRawValue() as FormValues;
    syncVisibility(this.resource().fields, form, raw, this.frozen());
    const current = this.record();
    const body = toBody(this.resource().fields, raw, { editing: !!current, root: raw });
    const frozen = this.frozen();
    const sent = Object.fromEntries(Object.entries(body).filter(([key]) => !frozen.includes(key)));
    const problem = form.invalid
      ? 'Revisa los campos marcados.'
      : (this.resource().check?.(body) ?? null);
    if (problem) {
      form.markAllAsTouched();
      this.error.set(problem);
      return;
    }
    await this.run(async () => {
      const saved = await firstValueFrom(
        current
          ? this.endpoint().update(current.id, { ...sent, version: current.version })
          : this.endpoint().create(sent),
      );
      form.markAsPristine();
      this.submitted.set(false);
      this.notice.set('Cambios guardados.');
      if (current) this.record.set(saved);
      else await this.router.navigate([this.resource().path, saved.id], { replaceUrl: true });
    });
  }

  protected async act(action: Action): Promise<void> {
    const current = this.record();
    const endpoint = this.endpoint();
    if (!current || this.busy()) return;
    const name = this.resource().name(current);
    const texts: Record<Action, [string, string, string]> = {
      publish: ['Publicar', `«${name}» será visible en la web pública.`, 'Publicado.'],
      unpublish: ['Despublicar', `«${name}» dejará de verse en la web pública.`, 'Despublicado.'],
      archive: [
        'Archivar',
        `«${name}» se archivará. ${this.resource().archiveNote ?? 'El panel no permite restaurarlo.'}`,
        'Archivado.',
      ],
    };
    const [title, message, done] = texts[action];
    if (!(await this.confirm.ask({ title, message, action: title }))) return;
    await this.run(async () => {
      const call = endpoint[action];
      if (!call) return;
      const saved = await firstValueFrom(call(current.id, current.version));
      this.form().markAsPristine();
      this.record.set(saved);
      this.notice.set(done);
    });
  }

  protected can(action: 'publish' | 'unpublish'): boolean {
    const status = this.record()?.status;
    return !!this.endpoint()[action] && status === (action === 'publish' ? 'DRAFT' : 'PUBLISHED');
  }

  protected reload(): void {
    this.conflict.set(false);
    this.error.set('');
    this.form().markAsPristine();
    this.loaded.reload();
  }

  protected readonly message = adminMessage;

  private async run(task: () => Promise<void>): Promise<void> {
    this.busy.set(true);
    this.error.set('');
    this.conflict.set(false);
    try {
      await task();
    } catch (error) {
      this.conflict.set(toApiError(error).kind === 'conflict');
      this.error.set(adminMessage(error));
    } finally {
      this.busy.set(false);
    }
  }
}
