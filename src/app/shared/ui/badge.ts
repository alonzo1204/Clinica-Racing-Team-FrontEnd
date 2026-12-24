import { Component, input } from '@angular/core';

/** The text carries the meaning; colour only reinforces it. */
@Component({
  selector: 'app-crt-badge',
  host: { '[class]': 'tone()' },
  template: `<ng-content />`,
  styles: `
    :host {
      display: inline-block;
      padding: 0 var(--crt-space-2);
      border: var(--crt-border-width) solid var(--crt-border-strong);
      border-radius: var(--crt-radius-pill);
      font-size: var(--crt-text-sm);
      font-weight: 600;
    }
    :host(.success) {
      border-color: var(--crt-success-text);
      color: var(--crt-success-text);
    }
    :host(.danger) {
      border-color: var(--crt-danger-text);
      color: var(--crt-danger-text);
    }
  `,
})
export class CrtBadge {
  readonly tone = input<'neutral' | 'success' | 'danger'>('neutral');
}
