import { booleanAttribute, Component, input } from '@angular/core';

@Component({
  selector: 'app-crt-card',
  host: { '[class.crt-hover-lift]': 'interactive()', '[class.interactive]': 'interactive()' },
  template: `<ng-content />`,
  styles: `
    :host {
      display: block;
      padding: var(--crt-space-6);
      border: var(--crt-border-width) solid var(--crt-border);
      border-top: var(--crt-accent-width) solid var(--crt-accent);
      border-radius: var(--crt-radius-md);
      background: var(--crt-surface-raised);
      box-shadow: var(--crt-shadow-1);
    }
    :host(.interactive:hover),
    :host(.interactive:focus-within) {
      box-shadow: var(--crt-shadow-2);
    }
  `,
})
export class CrtCard {
  readonly interactive = input(false, { transform: booleanAttribute });
}
