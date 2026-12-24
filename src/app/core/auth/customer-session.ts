import { inject, Injectable } from '@angular/core';
import { CustomerAuthApi, CustomerProfile } from '@api/customer-auth.api';
import { AuthSession } from './auth-session';

@Injectable({ providedIn: 'root' })
export class CustomerSession extends AuthSession<CustomerProfile> {
  constructor() {
    super('customer', inject(CustomerAuthApi));
  }
}
