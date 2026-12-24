import { Component, input } from '@angular/core';

/** Full page or section failure. Actions and detail are projected. */
@Component({
  selector: 'app-crt-error-state',
  template: `
    <span class="mark" aria-hidden="true">!</span>
    @if (level() === 1) {
      <h1>{{ heading() }}</h1>
    } @else {
      <h2>{{ heading() }}</h2>
    }
    <ng-content />
  `,
  styleUrl: './state-panel.scss',
  styles: `
    .mark {
      display: inline-grid;
      place-items: center;
      width: 3rem;
      height: 3rem;
      border: var(--crt-accent-width) solid var(--crt-danger-text);
      border-radius: 50%;
      color: var(--crt-danger-text);
      font: 700 var(--crt-text-xl) / 1 var(--crt-font-display);
    }
  `,
})
export class CrtErrorState {
  readonly heading = input.required<string>();
  readonly level = input<1 | 2>(2);
}
