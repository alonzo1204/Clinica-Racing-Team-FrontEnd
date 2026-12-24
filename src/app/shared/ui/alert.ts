import { Component, input } from '@angular/core';

/** `status` is announced politely; use `alert` only for failures that need attention now. */
@Component({
  selector: 'app-crt-alert',
  host: { '[class]': 'tone()', '[attr.role]': "tone() === 'danger' ? 'alert' : 'status'" },
  template: `<ng-content />`,
  styles: `
    :host {
      display: block;
      margin-block: var(--crt-space-3);
      padding: var(--crt-space-2) var(--crt-space-4);
      border-left: 4px solid var(--crt-border-strong);
      background: var(--crt-surface-raised);
    }
    :host(.success) {
      border-color: var(--crt-success-text);
    }
    :host(.danger) {
      border-color: var(--crt-danger-text);
    }
  `,
})
export class CrtAlert {
  readonly tone = input<'info' | 'success' | 'danger'>('info');
}
