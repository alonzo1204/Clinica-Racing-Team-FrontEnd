import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { firstValueFrom, map, startWith } from 'rxjs';
import { ContactRequest, CustomerAccountApi, MailChannel } from '@api/customer-account.api';
import { CustomerSession } from '@core/auth/customer-session';
import { CrtButton } from '@shared/ui/button';
import {
  accountMessage,
  cleanProof,
  EMAIL,
  PASSWORD,
  PHONE,
  proofValidator,
} from '../shared/account-forms';
import { ChannelChoice } from '../shared/channel-choice';
import { ProofField } from '../shared/proof-field';
import { signedOut } from '../shared/signed-out';

type Purpose = ContactRequest['purpose'];

/** Verifying or changing the email or the phone. Each contact is verified on its own. */
@Component({
  selector: 'app-customer-verification',
  imports: [ReactiveFormsModule, CrtButton, ChannelChoice, ProofField],
  templateUrl: './verification.html',
  styleUrl: '../shared/account-forms.scss',
})
export class Verification {
  private readonly api = inject(CustomerAccountApi);
  private readonly leave = signedOut();
  private readonly fb = inject(FormBuilder).nonNullable;
  protected readonly session = inject(CustomerSession);

  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly notice = signal('');
  /** The request that is waiting for its code. */
  protected readonly pending = signal<ContactRequest | null>(null);

  protected readonly form = this.fb.group({
    purpose: this.fb.control<Purpose>('EMAIL_VERIFICATION'),
    channel: this.fb.control<MailChannel>('EMAIL_OTP'),
    newEmail: ['', EMAIL],
    newPhone: ['', [Validators.required, Validators.pattern(PHONE)]],
    currentPassword: ['', PASSWORD],
  });
  protected readonly proof = this.fb.control('', proofValidator);

  protected readonly purpose = toSignal(
    this.form.controls.purpose.valueChanges.pipe(startWith('EMAIL_VERIFICATION' as Purpose)),
    { requireSync: true },
  );
  protected readonly isPhone = computed(() => this.purpose().startsWith('PHONE'));
  protected readonly isChange = computed(() => this.purpose().endsWith('CHANGE'));
  protected readonly needsPhone = computed(
    () => this.purpose() === 'PHONE_VERIFICATION' && !this.session.profile()?.phone,
  );
  protected readonly numeric = toSignal(
    this.form.controls.channel.valueChanges.pipe(map((channel) => channel === 'EMAIL_OTP')),
    { initialValue: true },
  );

  protected async request(): Promise<void> {
    const body = this.body();
    if (!body) return;
    await this.run(async () => {
      await firstValueFrom(this.api.requestContact(body));
      this.proof.reset('');
      this.pending.set(body);
      this.notice.set(
        body.channel === 'SMS_OTP'
          ? 'Si el envío por SMS está disponible, recibirás un código en tu teléfono.'
          : 'Si el envío está disponible, recibirás un código por correo.',
      );
    });
  }

  protected async confirm(): Promise<void> {
    const pending = this.pending();
    if (!pending) return;
    if (this.proof.invalid) return this.proof.markAsTouched();
    await this.run(async () => {
      await firstValueFrom(
        this.api.confirmContact({ ...pending, proof: cleanProof(this.proof.value) }),
      );
      // A new email or phone closes every session on the server.
      if (pending.purpose.endsWith('CHANGE')) return this.leave();
      this.cancel();
      await this.session.reloadProfile();
      this.notice.set('Verificación completada.');
    });
  }

  protected cancel(): void {
    this.pending.set(null);
    this.proof.reset('');
    this.form.controls.currentPassword.reset('');
    this.notice.set('');
    this.error.set('');
  }

  /** Only the fields the chosen purpose admits; anything extra is rejected. */
  private body(): ContactRequest | null {
    const { controls } = this.form;
    const needed = [
      ...(this.purpose() === 'EMAIL_CHANGE' ? [controls.newEmail] : []),
      ...(this.purpose() === 'PHONE_CHANGE' ? [controls.newPhone] : []),
      ...(this.isChange() ? [controls.currentPassword] : []),
    ];
    if (needed.some((control) => control.invalid)) {
      for (const control of needed) control.markAsTouched();
      return null;
    }
    const v = this.form.getRawValue();
    return {
      purpose: v.purpose,
      channel: this.isPhone() ? 'SMS_OTP' : v.channel,
      ...(v.purpose === 'EMAIL_CHANGE' && { newEmail: v.newEmail }),
      ...(v.purpose === 'PHONE_CHANGE' && { newPhone: v.newPhone }),
      ...(this.isChange() && { currentPassword: v.currentPassword }),
    };
  }

  private async run(task: () => Promise<void>): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    try {
      await task();
    } catch (error) {
      this.error.set(
        accountMessage(
          error,
          'No se pudo completar: el código o la contraseña no son válidos, o el código venció.',
        ),
      );
    } finally {
      this.busy.set(false);
    }
  }
}
