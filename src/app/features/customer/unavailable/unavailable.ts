import { Component, inject } from '@angular/core';
import { CustomerSession } from '@core/auth/customer-session';
import { ServiceUnavailable } from '@shared/components/service-unavailable/service-unavailable';

@Component({
  selector: 'app-customer-unavailable',
  imports: [ServiceUnavailable],
  template: `<app-service-unavailable area="/account" [session]="session" />`,
})
export class CustomerUnavailable {
  protected readonly session = inject(CustomerSession);
}
