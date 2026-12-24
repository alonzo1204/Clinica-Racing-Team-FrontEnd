import { Component, input } from '@angular/core';

@Component({
  selector: 'app-crt-section-heading',
  template: `
    @if (level() === 1) {
      <h1>{{ heading() }}</h1>
    } @else {
      <h2>{{ heading() }}</h2>
    }
    <span class="stripe" aria-hidden="true"></span>
    <ng-content />
  `,
  styles: `
    :host {
      display: block;
      margin-bottom: var(--crt-space-6);
    }
    h1,
    h2 {
      margin: 0 0 var(--crt-space-2);
    }
    .stripe {
      display: block;
      width: 4rem;
      height: var(--crt-accent-width);
      background: var(--crt-gradient-racing);
      transform: skewX(-30deg);
    }
  `,
})
export class CrtSectionHeading {
  readonly heading = input.required<string>();
  readonly level = input<1 | 2>(2);
}
