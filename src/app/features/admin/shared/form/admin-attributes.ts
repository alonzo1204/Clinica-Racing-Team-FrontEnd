import { Component, DestroyRef, effect, inject, input, signal, untracked } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { CrtButton } from '@shared/ui/button';
import { Field, FieldOf, FormValues } from './fields';
import { setAttributeControls } from './form-model';

/** Fields that depend on the chosen category. */
@Component({
  selector: 'app-admin-attributes',
  imports: [ReactiveFormsModule, CrtButton],
  template: `
    @if (!categoryId()) {
      <p>Elige primero una categoría.</p>
    } @else if (definitions.error()) {
      <p role="alert">No se pudieron cargar los atributos de la categoría.</p>
      <button appCrtButton variant="secondary" type="button" (click)="definitions.reload()">
        Reintentar
      </button>
    } @else if (definitions.isLoading()) {
      <p role="status">Cargando atributos…</p>
    } @else {
      @for (item of ready(); track item.key) {
        <div class="field">
          <label [for]="'attr-' + item.key">{{ item.label }}{{ item.required ? ' *' : '' }}</label>
          @switch (item.kind) {
            @case ('select') {
              <select [id]="'attr-' + item.key" [formControl]="control(item.key)">
                <option value="">— Sin dato —</option>
                @for (option of $any(item).options; track option.value) {
                  <option [value]="option.value">{{ option.label }}</option>
                }
              </select>
            }
            @case ('checks') {
              <select [id]="'attr-' + item.key" multiple [formControl]="control(item.key)">
                @for (option of $any(item).options; track option.value) {
                  <option [value]="option.value">{{ option.label }}</option>
                }
              </select>
            }
            @case ('number') {
              <input
                [id]="'attr-' + item.key"
                type="number"
                step="any"
                [formControl]="control(item.key)"
              />
            }
            @default {
              <input [id]="'attr-' + item.key" type="text" [formControl]="control(item.key)" />
            }
          }
        </div>
      } @empty {
        <p>La categoría no define atributos.</p>
      }
    }
  `,
  styles: `
    :host,
    .field {
      display: grid;
      gap: var(--crt-space-2);
    }
  `,
})
export class AdminAttributes {
  readonly field = input.required<FieldOf<'attributes'>>();
  readonly group = input.required<FormGroup>();
  readonly categoryId = input.required<string>();
  readonly values = input<FormValues>({});

  protected readonly ready = signal<Field[]>([]);
  protected readonly definitions = rxResource({
    params: () => this.categoryId() || undefined,
    stream: ({ params }) => this.field().definitions(params),
  });

  constructor() {
    inject(DestroyRef).onDestroy(() => this.ready.set([]));
    effect(() => {
      const fields = this.definitions.hasValue() ? this.definitions.value() : [];
      untracked(() => {
        // Keeps what was typed when the definitions reload.
        const typed = this.group().getRawValue() as FormValues;
        setAttributeControls(this.group(), fields, { ...this.values(), ...typed });
        this.ready.set(fields);
      });
    });
  }

  protected control(key: string) {
    return this.group().controls[key] as FormControl;
  }
}
