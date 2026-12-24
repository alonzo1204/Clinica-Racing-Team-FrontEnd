import { Component, computed, input } from '@angular/core';
import { userMessage } from '@core/http/api-error';
import { CrtButton } from './button';
import { CrtErrorState } from './error-state';
import { CrtSkeleton } from './skeleton';

export interface Reloadable {
  isLoading(): boolean;
  error(): unknown;
  reload(): boolean;
}

/** Loading and failure (with a safe retry: these are reads) of one resource. */
@Component({
  selector: 'app-crt-load-state',
  imports: [CrtButton, CrtErrorState, CrtSkeleton],
  template: `
    @if (resource().isLoading()) {
      <p role="status" class="crt-sr-only">Cargando…</p>
      <app-crt-skeleton [lines]="4" height="3rem" />
    } @else if (message()) {
      <app-crt-error-state heading="No pudimos cargar el contenido">
        <p role="alert">{{ message() }}</p>
        <button appCrtButton type="button" (click)="resource().reload()">Reintentar</button>
      </app-crt-error-state>
    }
  `,
})
export class CrtLoadState {
  readonly resource = input.required<Reloadable>();
  protected readonly message = computed(() => {
    const error = this.resource().error();
    return error ? userMessage(error) : null;
  });
}
