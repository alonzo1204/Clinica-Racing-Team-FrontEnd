import { inject, Type } from '@angular/core';
import { CanActivateFn, RedirectCommand, Router } from '@angular/router';
import { AdminSession } from './admin-session';
import { AuthSession } from './auth-session';
import { CustomerSession } from './customer-session';
import { Area, loginUrlTree, safeReturnUrl } from './return-url';

// Guards steer navigation only; the backend authorises every request.
function authGuard(sessionType: Type<AuthSession<unknown>>, area: Area): CanActivateFn {
  return async (_route, state) => {
    const session = inject(sessionType);
    const router = inject(Router);
    await session.restore();

    if (session.isAuthenticated()) return true;
    if (session.status() === 'unavailable') {
      const tree = router.createUrlTree([area, 'unavailable'], {
        queryParams: { returnUrl: state.url },
      });
      return new RedirectCommand(tree, { skipLocationChange: false, replaceUrl: true });
    }
    const login = loginUrlTree(area, state.url, session.status() === 'expired');
    return router.createUrlTree(login.commands, { queryParams: login.queryParams });
  };
}

/** Keeps signed-in users away from the login page. */
function guestGuard(sessionType: Type<AuthSession<unknown>>, area: Area): CanActivateFn {
  return async (route) => {
    const session = inject(sessionType);
    const router = inject(Router);
    await session.restore();

    return session.isAuthenticated()
      ? router.parseUrl(safeReturnUrl(route.queryParams['returnUrl'], area))
      : true;
  };
}

export const adminAuthGuard = authGuard(AdminSession, '/admin');
export const adminGuestGuard = guestGuard(AdminSession, '/admin');
export const customerAuthGuard = authGuard(CustomerSession, '/account');
export const customerGuestGuard = guestGuard(CustomerSession, '/account');

/** List after `adminAuthGuard`. Requires any of the permissions from `/admin/auth/me`. */
export function permissionGuard(...permissions: string[]): CanActivateFn {
  return async () => {
    const session = inject(AdminSession);
    const router = inject(Router);
    await session.restore();

    return permissions.some((p) => session.has(p)) || router.parseUrl('/admin/forbidden');
  };
}
