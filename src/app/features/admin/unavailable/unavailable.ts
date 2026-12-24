import { Component, inject } from '@angular/core';
import { AdminSession } from '@core/auth/admin-session';
import { ServiceUnavailable } from '@shared/components/service-unavailable/service-unavailable';

@Component({
  selector: 'app-admin-unavailable',
  imports: [ServiceUnavailable],
  template: `<app-service-unavailable area="/admin" [session]="session" />`,
})
export class AdminUnavailable {
  protected readonly session = inject(AdminSession);
}
