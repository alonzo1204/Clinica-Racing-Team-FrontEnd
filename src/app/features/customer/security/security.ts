import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { CustomerAccountApi } from '@api/customer-account.api';
import { CrtButton } from '@shared/ui/button';
import { accountMessage, matching, PASSWORD } from '../shared/account-forms';
import { signedOut } from '../shared/signed-out';

/** The contract has no session list: only closing all of them. */
@Component({
  selector: 'app-customer-security',
  imports: [ReactiveFormsModule, CrtButton],
  template: `
    <h1>Seguridad</h1>
    <p class="error" role="alert">{{ error() }}</p>

    <form [formGroup]="form" (ngSubmit)="change()" novalidate>
      <h2>Cambiar contraseña</h2>
      <p class="hint">Al cambiarla se cierran todas tus sesiones.</p>
      <div class="field">
        <label for="current">Contraseña actual</label>
        <input
          id="current"
          type="password"
          autocomplete="current-password"
          formControlName="current"
        />
      </div>
      <div class="field">
        <label for="password">Contraseña nueva (mínimo 12 caracteres)</label>
        <input
          id="password"
          type="password"
          autocomplete="new-password"
          formControlName="password"
        />
        @if (form.controls.password.touched && form.controls.password.invalid) {
          <p class="error">Usa entre 12 y 128 caracteres.</p>
        }
      </div>
      <div class="field">
        <label for="confirmation">Repite la contraseña nueva</label>
        <input
          id="confirmation"
          type="password"
          autocomplete="new-password"
          formControlName="confirmation"
        />
        @if (form.controls.confirmation.touched && form.errors?.['mismatch']) {
          <p class="error">Las contraseñas no coinciden.</p>
        }
      </div>
      <button appCrtButton type="submit" [loading]="busy()">Cambiar contraseña</button>
    </form>

    <h2>Sesiones</h2>
    <p class="hint">Cierra tu cuenta en todos los dispositivos, incluido este.</p>
    @if (confirming()) {
      <p class="actions">
        <button appCrtButton type="button" [loading]="busy()" (click)="revoke()">
          Sí, cerrar todas
        </button>
        <button appCrtButton variant="secondary" type="button" (click)="confirming.set(false)">
          Cancelar
        </button>
      </p>
    } @else {
      <button appCrtButton variant="secondary" type="button" (click)="confirming.set(true)">
        Cerrar todas las sesiones
      </button>
    }
  `,
  styleUrl: '../shared/account-forms.scss',
})
export class Security {
  private readonly api = inject(CustomerAccountApi);
  private readonly leave = signedOut();
  private readonly fb = inject(FormBuilder).nonNullable;

  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly confirming = signal(false);
  protected readonly form = this.fb.group(
    {
      current: ['', [Validators.required, Validators.maxLength(128)]],
      password: ['', PASSWORD],
      confirmation: ['', Validators.required],
    },
    { validators: matching('password', 'confirmation') },
  );

  protected async change(): Promise<void> {
    if (this.form.invalid) return this.form.markAllAsTouched();
    const { current, password } = this.form.getRawValue();
    await this.run(() => firstValueFrom(this.api.changePassword(current, password)));
  }

  protected async revoke(): Promise<void> {
    await this.run(() => firstValueFrom(this.api.revokeAll()));
  }

  private async run(task: () => Promise<void>): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    try {
      await task();
      this.form.reset();
      await this.leave();
    } catch (error) {
      this.error.set(accountMessage(error, 'La contraseña actual no es correcta.'));
    } finally {
      this.busy.set(false);
    }
  }
}
