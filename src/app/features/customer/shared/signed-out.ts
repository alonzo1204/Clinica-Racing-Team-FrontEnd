import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { CustomerSession } from '@core/auth/customer-session';

/** After a change that revokes every session: forget this one and ask to sign in again. */
export function signedOut() {
  const session = inject(CustomerSession);
  const router = inject(Router);
  return async () => {
    session.discard();
    await router.navigate(['/account/login'], {
      queryParams: { reason: 'updated' },
      replaceUrl: true,
    });
  };
}
