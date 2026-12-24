import {
  Component,
  effect,
  ElementRef,
  inject,
  Injectable,
  signal,
  viewChild,
} from '@angular/core';
import { CrtButton } from '@shared/ui/button';

export interface Question {
  title: string;
  message: string;
  action: string;
}

/** One pending confirmation at a time, answered by `AdminConfirmDialog` in the layout. */
@Injectable({ providedIn: 'root' })
export class Confirm {
  private resolve: ((answer: boolean) => void) | null = null;
  readonly question = signal<Question | null>(null);

  ask(question: Question): Promise<boolean> {
    this.answer(false);
    this.question.set(question);
    return new Promise((resolve) => (this.resolve = resolve));
  }

  answer(answer: boolean): void {
    this.question.set(null);
    this.resolve?.(answer);
    this.resolve = null;
  }
}

@Component({
  selector: 'app-admin-confirm-dialog',
  imports: [CrtButton],
  template: `
    <dialog #dialog aria-labelledby="confirm-title" (close)="confirm.answer(false)">
      @if (confirm.question(); as question) {
        <h2 id="confirm-title">{{ question.title }}</h2>
        <p>{{ question.message }}</p>
        <div>
          <button appCrtButton variant="secondary" type="button" (click)="confirm.answer(false)">
            Cancelar
          </button>
          <button appCrtButton type="button" (click)="confirm.answer(true)">
            {{ question.action }}
          </button>
        </div>
      }
    </dialog>
  `,
  styles: `
    dialog {
      width: min(calc(100% - 2rem), 28rem);
      border: var(--crt-border-width) solid var(--crt-border);
      border-top: var(--crt-accent-width) solid var(--crt-accent);
      border-radius: var(--crt-radius-md);
      background: var(--crt-surface-raised);
      color: var(--crt-text);
    }
    dialog::backdrop {
      background: rgb(0 0 0 / 65%);
    }
    h2 {
      margin-top: 0;
    }
    div {
      display: flex;
      justify-content: flex-end;
      gap: var(--crt-space-2);
    }
  `,
})
export class AdminConfirmDialog {
  protected readonly confirm = inject(Confirm);
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  constructor() {
    effect(() => {
      const element = this.dialog().nativeElement;
      if (typeof element.showModal !== 'function') return;
      if (this.confirm.question() && !element.open) element.showModal();
      else if (!this.confirm.question() && element.open) element.close();
    });
  }
}
