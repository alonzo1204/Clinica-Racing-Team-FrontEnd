import { Component, DestroyRef, inject, input, OnInit, output, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { CrtButton } from '@shared/ui/button';

/** Server rule: a new code can be requested after one minute; each code lives five. */
export const RESEND_SECONDS = 60;

/**
 * One code input that accepts typing, pasting and the phone's one-time-code autofill. The value
 * only lives in the form: it is never logged, stored or put in a URL.
 */
@Component({
  selector: 'app-proof-field',
  imports: [ReactiveFormsModule, CrtButton],
  template: `
    <div class="field">
      <label for="proof">Código recibido</label>
      <input
        id="proof"
        type="text"
        maxlength="64"
        autocomplete="one-time-code"
        autocapitalize="off"
        spellcheck="false"
        [attr.inputmode]="numeric() ? 'numeric' : 'text'"
        [formControl]="control()"
        [attr.aria-invalid]="(control().touched && control().invalid) || null"
        aria-describedby="proof-help"
      />
      <p id="proof-help" class="hint">
        Vence 5 minutos después de enviarse y sirve una sola vez. Tras varios intentos fallidos se
        bloquea.
      </p>
      @if (control().touched && control().invalid) {
        <p class="error">Escribe el código completo tal como llegó.</p>
      }
      <p class="actions">
        <button
          appCrtButton
          variant="ghost"
          type="button"
          [disabled]="left() > 0"
          (click)="again()"
        >
          Pedir otro código
        </button>
        @if (left() > 0) {
          <span class="hint">Disponible en {{ left() }} s</span>
        }
      </p>
    </div>
  `,
  styleUrl: './account-forms.scss',
})
export class ProofField implements OnInit {
  readonly control = input.required<FormControl<string>>();
  readonly numeric = input(true);
  readonly resend = output();

  protected readonly left = signal(0);
  private timer: ReturnType<typeof setInterval> | undefined;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearInterval(this.timer));
  }

  ngOnInit(): void {
    this.wait();
  }

  protected again(): void {
    this.control().reset('');
    this.resend.emit();
    this.wait();
  }

  private wait(): void {
    clearInterval(this.timer);
    this.left.set(RESEND_SECONDS);
    this.timer = setInterval(() => {
      this.left.update((value) => value - 1);
      if (this.left() <= 0) clearInterval(this.timer);
    }, 1000);
  }
}
