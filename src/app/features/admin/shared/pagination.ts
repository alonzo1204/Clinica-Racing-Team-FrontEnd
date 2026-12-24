import { Component, input, output } from '@angular/core';
import { CrtButton } from '@shared/ui/button';

/** The API reports no totals: there is a next page only while the current one comes back full. */
@Component({
  selector: 'app-admin-pagination',
  imports: [CrtButton],
  template: `
    <nav aria-label="Paginación">
      <button
        appCrtButton
        variant="secondary"
        type="button"
        [disabled]="page() <= 1"
        (click)="go.emit(page() - 1)"
      >
        Anterior
      </button>
      <span>Página {{ page() }}</span>
      <button
        appCrtButton
        variant="secondary"
        type="button"
        [disabled]="!hasNext()"
        (click)="go.emit(page() + 1)"
      >
        Siguiente
      </button>
    </nav>
  `,
  styles: `
    nav {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: var(--crt-space-4);
      margin-top: var(--crt-space-4);
    }
  `,
})
export class AdminPagination {
  readonly page = input.required<number>();
  readonly hasNext = input.required<boolean>();
  readonly go = output<number>();
}
