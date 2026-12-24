import { Component, input } from '@angular/core';

/** Page title with its main actions projected. */
@Component({
  selector: 'app-admin-page-header',
  template: `
    <h1>{{ heading() }}</h1>
    <div class="actions"><ng-content /></div>
  `,
  styles: `
    :host {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: var(--crt-space-3);
      margin-bottom: var(--crt-space-4);
    }
    h1 {
      margin: 0;
      font-size: var(--crt-text-xl);
    }
    .actions {
      display: flex;
      flex-wrap: wrap;
      gap: var(--crt-space-2);
    }
  `,
})
export class AdminPageHeader {
  readonly heading = input.required<string>();
}
