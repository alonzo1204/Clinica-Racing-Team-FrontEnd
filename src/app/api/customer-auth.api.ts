import { inject, Injectable } from '@angular/core';
import { map } from 'rxjs';
import { AuthApi, Credentials } from '@core/auth/auth-api';
import { authMode } from '@core/http/api-context';
import { BROWSER_ORIGIN, CSRF_VALUE, toGrant } from './api-response';
import { DefaultService } from './generated/core/api/default.service';
import { CustomerPrivate } from './generated/core/model/customerPrivate';

export type CustomerProfile = CustomerPrivate;

const options = (mode: Parameters<typeof authMode>[0]) => ({
  context: authMode(mode),
  transferCache: false,
});

@Injectable({ providedIn: 'root' })
export class CustomerAuthApi implements AuthApi<CustomerProfile> {
  private readonly api = inject(DefaultService);

  login(credentials: Credentials) {
    return this.api
      .customerAuthLoginPost(
        BROWSER_ORIGIN,
        CSRF_VALUE,
        credentials,
        'body',
        false,
        options('anonymous'),
      )
      .pipe(map((response) => toGrant(response.data)));
  }

  refresh() {
    return this.api
      .customerAuthRefreshPost(BROWSER_ORIGIN, CSRF_VALUE, 'body', false, options('anonymous'))
      .pipe(map((response) => toGrant(response.data)));
  }

  logout() {
    return this.api
      .customerAuthLogoutPost(BROWSER_ORIGIN, CSRF_VALUE, 'body', false, options('attach-only'))
      .pipe(map(() => undefined));
  }

  profile() {
    return this.api
      .customerProfileGet('body', false, options('auto'))
      .pipe(map((response) => response.data));
  }
}
