import { Component, effect, ElementRef, input, model, viewChild } from '@angular/core';
import { CrtButton } from './button';

let nextId = 0;

/** Native modal <dialog>: the browser provides focus containment, Escape and focus return. */
@Component({
  selector: 'app-crt-dialog',
  imports: [CrtButton],
  template: `
    <dialog #dialog [attr.aria-labelledby]="titleId" (close)="open.set(false)">
      <h2 [id]="titleId">{{ heading() }}</h2>
      <ng-content />
      <form method="dialog">
        <button appCrtButton variant="secondary">Cerrar</button>
      </form>
    </dialog>
  `,
  styles: `
    dialog {
      width: min(calc(100% - 2rem), 28rem);
      padding: var(--crt-space-6);
      border: var(--crt-border-width) solid var(--crt-border);
      border-top: var(--crt-accent-width) solid var(--crt-accent);
      border-radius: var(--crt-radius-md);
      background: var(--crt-surface-raised);
      color: var(--crt-text);
      box-shadow: var(--crt-shadow-2);
    }
    dialog[open] {
      animation: crt-scale var(--crt-duration-base) var(--crt-ease-out);
    }
    dialog::backdrop {
      background: rgb(0 0 0 / 65%);
    }
    h2 {
      margin-top: 0;
    }
    form {
      text-align: right;
    }
  `,
})
export class CrtDialog {
  readonly heading = input.required<string>();
  readonly open = model(false);
  protected readonly titleId = `crt-dialog-${nextId++}`;
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  constructor() {
    effect(() => {
      const element = this.dialog().nativeElement;
      // Server rendering has no modal support.
      if (typeof element.showModal !== 'function') return;
      if (this.open() && !element.open) element.showModal();
      else if (!this.open() && element.open) element.close();
    });
  }
}
