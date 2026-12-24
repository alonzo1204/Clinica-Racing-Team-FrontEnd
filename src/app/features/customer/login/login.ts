import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CustomerSession } from '@core/auth/customer-session';
import { LoginForm } from '@shared/components/login-form/login-form';

@Component({
  selector: 'app-customer-login',
  imports: [LoginForm, RouterLink],
  template: `
    <app-login-form heading="Ingresa a tu cuenta" area="/account" [session]="session">
      <p><a routerLink="/account/registro">Crear una cuenta</a></p>
      <p><a routerLink="/account/recuperar">Olvidé mi contraseña</a></p>
    </app-login-form>
  `,
})
export class CustomerLogin {
  protected readonly session = inject(CustomerSession);
}
