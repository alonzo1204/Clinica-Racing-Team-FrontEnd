import { Component, inject } from '@angular/core';
import { CustomerSession } from '@core/auth/customer-session';
import { LoginForm } from '@shared/components/login-form/login-form';

@Component({
  selector: 'app-customer-login',
  imports: [LoginForm],
  template: `<app-login-form heading="Ingresa a tu cuenta" area="/account" [session]="session" />`,
})
export class CustomerLogin {
  protected readonly session = inject(CustomerSession);
}
