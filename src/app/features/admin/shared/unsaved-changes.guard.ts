import { inject } from '@angular/core';
import { CanDeactivateFn } from '@angular/router';
import { AdminSession } from '@core/auth/admin-session';
import { Confirm } from '@layouts/admin-layout/confirm';

export interface Unsaved {
  hasUnsavedChanges(): boolean;
}

/** Never holds back a closed session: the redirect to login must go through. */
export const unsavedChangesGuard: CanDeactivateFn<Unsaved> = (component) => {
  if (!inject(AdminSession).isAuthenticated() || !component.hasUnsavedChanges()) return true;
  return inject(Confirm).ask({
    title: 'Cambios sin guardar',
    message: 'Si sales ahora se perderán los cambios.',
    action: 'Salir sin guardar',
  });
};
