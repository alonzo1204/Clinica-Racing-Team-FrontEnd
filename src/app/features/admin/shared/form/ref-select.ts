import { Component, computed, inject, input, OnInit, signal, DestroyRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { CrtButton } from '@shared/ui/button';
import { adminMessage } from '../errors';
import { Option, RefSource } from './fields';

/** Select over an API list, loaded a page at a time, with text search where supported. */
@Component({
  selector: 'app-admin-ref-select',
  imports: [ReactiveFormsModule, CrtButton],
  template: `
    @if (source().search) {
      <span class="search">
        <input
          #text
          type="search"
          maxlength="80"
          [attr.aria-label]="'Buscar ' + label()"
          (keydown.enter)="$event.preventDefault(); load(1, text.value)"
        />
        <button appCrtButton variant="secondary" type="button" (click)="load(1, text.value)">
          Buscar
        </button>
      </span>
    }
    <select [id]="inputId()" [formControl]="control()" [attr.aria-label]="label()">
      <option value="">— Sin elegir —</option>
      @for (option of options(); track option.value) {
        <option [value]="option.value" [selected]="option.value === control().value">
          {{ option.label }}
        </option>
      }
    </select>
    @if (more()) {
      <button appCrtButton variant="ghost" type="button" [disabled]="busy()" (click)="next()">
        Cargar más
      </button>
    }
    @if (error()) {
      <span role="alert">{{ error() }}</span>
      <button appCrtButton variant="secondary" type="button" (click)="load(1, text)">
        Reintentar
      </button>
    }
  `,
  styles: `
    :host,
    .search {
      display: flex;
      flex-wrap: wrap;
      gap: var(--crt-space-2);
    }
    select,
    input {
      flex: 1;
      min-width: 12rem;
    }
  `,
})
export class RefSelect implements OnInit {
  readonly source = input.required<RefSource>();
  readonly control = input.required<FormControl<string>>();
  readonly label = input.required<string>();
  readonly inputId = input.required<string>();

  private readonly destroyRef = inject(DestroyRef);
  private readonly loaded = signal<Option[]>([]);
  /** The stored choice, which may not be among the loaded pages. */
  private readonly current = signal<Option | null>(null);
  private page = 1;
  protected text = '';
  protected readonly more = signal(false);
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly options = computed(() => {
    const current = this.current();
    const loaded = this.loaded();
    return current && !loaded.some((o) => o.value === current.value)
      ? [current, ...loaded]
      : loaded;
  });

  ngOnInit(): void {
    this.load(1, '');
    const id = this.control().value;
    if (id) {
      this.source()
        .byId(id)
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: (option) => this.current.set(option),
          error: () => this.current.set({ value: id, label: 'Selección actual (sin acceso)' }),
        });
    }
  }

  protected next(): void {
    this.load(this.page + 1, this.text);
  }

  protected load(page: number, text: string): void {
    this.text = text.trim();
    this.busy.set(true);
    this.error.set('');
    this.source()
      .page(page, this.text)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ options, more }) => {
          this.page = page;
          this.loaded.update((list) => (page === 1 ? options : [...list, ...options]));
          this.more.set(more);
          this.busy.set(false);
        },
        error: (error: unknown) => {
          this.error.set(adminMessage(error));
          this.busy.set(false);
        },
      });
  }
}
