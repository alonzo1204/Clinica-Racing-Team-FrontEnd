import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { CustomerAccountApi, MailChannel } from '@api/customer-account.api';
import { CrtButton } from '@shared/ui/button';
import {
  accountMessage,
  cleanProof,
  EMAIL,
  matching,
  PASSWORD,
  proofValidator,
} from '../shared/account-forms';
import { ChannelChoice } from '../shared/channel-choice';
import { ProofField } from '../shared/proof-field';

@Component({
  selector: 'app-customer-recovery',
  imports: [ReactiveFormsModule, RouterLink, CrtButton, ChannelChoice, ProofField],
  template: `
    <h1>Recuperar contraseña</h1>
    <p class="error" role="alert">{{ error() }}</p>

    @switch (step()) {
      @case ('request') {
        <form [formGroup]="start" (ngSubmit)="request()" novalidate>
          <div class="field">
            <label for="email">Correo electrónico</label>
            <input id="email" type="email" autocomplete="email" formControlName="email" />
            @if (start.controls.email.touched && start.controls.email.invalid) {
              <p class="error">Ingresa un correo válido.</p>
            }
          </div>
          <app-channel-choice [control]="start.controls.channel" />
          <button appCrtButton type="submit" [loading]="busy()">Enviarme el código</button>
        </form>
      }
      @case ('reset') {
        <p role="status">
          Si existe una cuenta verificada para
          <strong>{{ start.controls.email.value }}</strong>, recibirás un código en unos minutos.
        </p>
        <form [formGroup]="reset" (ngSubmit)="save()" novalidate>
          <app-proof-field
            [control]="reset.controls.proof"
            [numeric]="start.controls.channel.value === 'EMAIL_OTP'"
            (resend)="request()"
          />
          <div class="field">
            <label for="password">Contraseña nueva (mínimo 12 caracteres)</label>
            <input
              id="password"
              type="password"
              autocomplete="new-password"
              formControlName="password"
            />
            @if (reset.controls.password.touched && reset.controls.password.invalid) {
              <p class="error">Usa entre 12 y 128 caracteres.</p>
            }
          </div>
          <div class="field">
            <label for="confirmation">Repite la contraseña</label>
            <input
              id="confirmation"
              type="password"
              autocomplete="new-password"
              formControlName="confirmation"
            />
            @if (reset.controls.confirmation.touched && reset.errors?.['mismatch']) {
              <p class="error">Las contraseñas no coinciden.</p>
            }
          </div>
          <button appCrtButton type="submit" [loading]="busy()">Guardar contraseña</button>
        </form>
      }
      @default {
        <p role="status">Contraseña actualizada. Las sesiones anteriores se cerraron.</p>
      }
    }
    <p><a routerLink="/account/login">Volver a ingresar</a></p>
  `,
  styleUrl: '../shared/account-forms.scss',
})
export class Recovery {
  private readonly api = inject(CustomerAccountApi);
  private readonly fb = inject(FormBuilder).nonNullable;

  protected readonly step = signal<'request' | 'reset' | 'done'>('request');
  protected readonly busy = signal(false);
  protected readonly error = signal('');

  protected readonly start = this.fb.group({
    email: ['', EMAIL],
    channel: this.fb.control<MailChannel>('EMAIL_OTP'),
  });
  protected readonly reset = this.fb.group(
    {
      proof: ['', proofValidator],
      password: ['', PASSWORD],
      confirmation: ['', Validators.required],
    },
    { validators: matching('password', 'confirmation') },
  );

  protected async request(): Promise<void> {
    if (this.start.invalid) return this.start.markAllAsTouched();
    const { email, channel } = this.start.getRawValue();
    await this.run(async () => {
      await firstValueFrom(this.api.forgot(email, channel));
      this.step.set('reset');
    });
  }

  protected async save(): Promise<void> {
    if (this.reset.invalid) return this.reset.markAllAsTouched();
    const { email, channel } = this.start.getRawValue();
    const { proof, password } = this.reset.getRawValue();
    await this.run(async () => {
      await firstValueFrom(
        this.api.recover({ email, channel, password, proof: cleanProof(proof) }),
      );
      this.reset.reset();
      this.step.set('done');
    });
  }

  private async run(task: () => Promise<void>): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    try {
      await task();
    } catch (error) {
      this.error.set(accountMessage(error, 'El código no es válido o ya venció. Pide otro.'));
    } finally {
      this.busy.set(false);
    }
  }
}
