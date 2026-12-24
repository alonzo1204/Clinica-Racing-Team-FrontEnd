import { Component, inject } from '@angular/core';
import { AdminSession } from '@core/auth/admin-session';
import { LoginForm } from '@shared/components/login-form/login-form';

@Component({
  selector: 'app-admin-login',
  imports: [LoginForm],
  template: `<app-login-form heading="Acceso administrativo" area="/admin" [session]="session" />`,
})
export class AdminLogin {
  protected readonly session = inject(AdminSession);
}
