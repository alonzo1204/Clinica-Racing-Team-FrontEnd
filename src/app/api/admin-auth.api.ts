import { inject, Injectable } from '@angular/core';
import { map } from 'rxjs';
import { AuthApi, Credentials } from '@core/auth/auth-api';
import { authMode } from '@core/http/api-context';
import { BROWSER_ORIGIN, CSRF_VALUE, toGrant } from './api-response';
import { DefaultService } from './generated/core/api/default.service';

export interface AdminProfile {
  id: string;
  emailVerified: boolean;
  phoneVerified: boolean;
  permissions: readonly string[];
}

const options = (mode: Parameters<typeof authMode>[0]) => ({
  context: authMode(mode),
  transferCache: false,
});

@Injectable({ providedIn: 'root' })
export class AdminAuthApi implements AuthApi<AdminProfile> {
  private readonly api = inject(DefaultService);

  login(credentials: Credentials) {
    return this.api
      .adminAuthLoginPost(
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
      .adminAuthRefreshPost(BROWSER_ORIGIN, CSRF_VALUE, 'body', false, options('anonymous'))
      .pipe(map((response) => toGrant(response.data)));
  }

  logout() {
    return this.api
      .adminAuthLogoutPost(BROWSER_ORIGIN, CSRF_VALUE, 'body', false, options('attach-only'))
      .pipe(map(() => undefined));
  }

  profile() {
    return this.api.adminAuthMeGet('body', false, options('auto')).pipe(
      map(({ data }): AdminProfile => {
        const permissions = data.permissions.filter((code): code is string => code !== null);
        return { ...data, id: data.id ?? '', permissions };
      }),
    );
  }
}
