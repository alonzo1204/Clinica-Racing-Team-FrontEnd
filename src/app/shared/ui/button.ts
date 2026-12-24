import { booleanAttribute, Component, input } from '@angular/core';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'icon';

/** Native button (and its semantics) with CRT variants plus loading, success and error states. */
@Component({
  selector: 'button[appCrtButton]',
  host: {
    '[class]': "'crt-btn crt-btn--' + variant()",
    '[class.is-success]': "state() === 'success'",
    '[class.is-error]': "state() === 'error'",
    '[disabled]': 'disabled() || loading()',
    '[attr.aria-busy]': 'loading() || null',
  },
  template: `
    @if (loading()) {
      <span class="spinner" aria-hidden="true"></span>
    } @else if (state() !== 'idle') {
      <span aria-hidden="true">{{ state() === 'success' ? '✓' : '!' }}</span>
    }
    <ng-content />
  `,
  styleUrl: './button.scss',
})
export class CrtButton {
  readonly variant = input<ButtonVariant>('primary');
  readonly state = input<'idle' | 'success' | 'error'>('idle');
  readonly loading = input(false, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });
}
