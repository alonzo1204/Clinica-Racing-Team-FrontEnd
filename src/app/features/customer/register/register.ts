import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { Activation, CustomerAccountApi, MailChannel } from '@api/customer-account.api';
import { CrtButton } from '@shared/ui/button';
import {
  accountMessage,
  cleanProof,
  EMAIL,
  matching,
  NAME,
  PASSWORD,
  PHONE,
  proofValidator,
} from '../shared/account-forms';
import { ChannelChoice } from '../shared/channel-choice';
import { ProofField } from '../shared/proof-field';

const DOCUMENTS = { DNI: /^\d{8}$/, CE: /^[A-Z0-9]{9,12}$/, PASSPORT: /^[A-Z0-9]{6,20}$/ };

/** Two server steps: ask for a code, then create the account with it. */
@Component({
  selector: 'app-customer-register',
  imports: [ReactiveFormsModule, RouterLink, CrtButton, ChannelChoice, ProofField],
  templateUrl: './register.html',
  styleUrl: '../shared/account-forms.scss',
})
export class Register {
  private readonly api = inject(CustomerAccountApi);
  private readonly fb = inject(FormBuilder).nonNullable;

  protected readonly step = signal<'request' | 'activate' | 'done'>('request');
  protected readonly busy = signal(false);
  protected readonly error = signal('');

  protected readonly start = this.fb.group({
    email: ['', EMAIL],
    channel: this.fb.control<MailChannel>('EMAIL_OTP'),
  });

  protected readonly details = this.fb.group(
    {
      proof: ['', proofValidator],
      firstName: ['', [Validators.required, Validators.maxLength(90), Validators.pattern(NAME)]],
      lastName: ['', [Validators.required, Validators.maxLength(90), Validators.pattern(NAME)]],
      country: ['PE', [Validators.required, Validators.pattern(/^[A-Za-z]{2}$/)]],
      phone: ['', Validators.pattern(PHONE)],
      documentType: this.fb.control<'' | 'DNI' | 'PASSPORT' | 'CE'>(''),
      documentNumber: [''],
      password: ['', PASSWORD],
      confirmation: ['', Validators.required],
    },
    {
      validators: [
        matching('password', 'confirmation'),
        (group) => {
          const type = group.get('documentType')?.value as keyof typeof DOCUMENTS | '';
          const number = String(group.get('documentNumber')?.value ?? '')
            .trim()
            .toUpperCase();
          const country = String(group.get('country')?.value ?? '').toUpperCase();
          if (!type) return number ? { document: 'Elige el tipo de documento.' } : null;
          if (!DOCUMENTS[type].test(number)) return { document: 'Revisa el número de documento.' };
          return type !== 'PASSPORT' && country !== 'PE'
            ? { document: 'DNI y carné de extranjería requieren el país PE.' }
            : null;
        },
      ],
    },
  );

  protected async request(): Promise<void> {
    if (this.start.invalid) return this.start.markAllAsTouched();
    const { email, channel } = this.start.getRawValue();
    await this.run(async () => {
      await firstValueFrom(this.api.register(email, channel));
      this.step.set('activate');
    });
  }

  protected async activate(): Promise<void> {
    if (this.details.invalid) {
      this.details.markAllAsTouched();
      this.error.set('Revisa los campos marcados.');
      return;
    }
    const { email, channel } = this.start.getRawValue();
    const v = this.details.getRawValue();
    const body: Activation = {
      channel,
      proof: cleanProof(v.proof),
      password: v.password,
      profile: {
        email,
        firstName: v.firstName.trim(),
        lastName: v.lastName.trim(),
        country: v.country.toUpperCase(),
        ...(v.phone && { phone: v.phone }),
        ...(v.documentType && {
          documentType: v.documentType,
          documentNumber: v.documentNumber.trim().toUpperCase(),
        }),
      },
    };
    await this.run(async () => {
      await firstValueFrom(this.api.activate(body));
      this.details.reset();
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
      this.error.set(
        accountMessage(
          error,
          'No se pudo activar la cuenta: el código no es válido o venció, o los datos no se ' +
            'pueden usar. Pide otro código o intenta ingresar.',
        ),
      );
    } finally {
      this.busy.set(false);
    }
  }
}
