import { Component, input } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MailChannel } from '@api/customer-account.api';

@Component({
  selector: 'app-channel-choice',
  imports: [ReactiveFormsModule],
  template: `
    <fieldset>
      <legend>¿Qué código quieres recibir por correo?</legend>
      <label class="choice">
        <input type="radio" [formControl]="control()" value="EMAIL_OTP" />
        Código corto de 6 dígitos
      </label>
      <label class="choice">
        <input type="radio" [formControl]="control()" value="EMAIL_LINK" />
        Código largo para copiar y pegar
      </label>
    </fieldset>
  `,
  styleUrl: './account-forms.scss',
})
export class ChannelChoice {
  readonly control = input.required<FormControl<MailChannel>>();
}
