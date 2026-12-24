import { Component, inject } from '@angular/core';
import { CustomerSession } from '@core/auth/customer-session';

@Component({
  selector: 'app-account-home',
  template: `
    <h1>Mi cuenta</h1>
    @if (session.profile(); as profile) {
      <p>Hola, {{ profile.firstName }} {{ profile.lastName }}.</p>
      <dl>
        <dt>Correo</dt>
        <dd>{{ profile.email }}</dd>
        <dt>Correo verificado</dt>
        <dd>{{ profile.emailVerifiedAt ? 'Sí' : 'No' }}</dd>
        <dt>Teléfono verificado</dt>
        <dd>{{ profile.phoneVerifiedAt ? 'Sí' : 'No' }}</dd>
      </dl>
    }
  `,
})
export class AccountHome {
  protected readonly session = inject(CustomerSession);
}
