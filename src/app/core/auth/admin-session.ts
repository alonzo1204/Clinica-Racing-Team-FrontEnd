import { inject, Injectable } from '@angular/core';
import { AdminAuthApi, AdminProfile } from '@api/admin-auth.api';
import { AuthSession } from './auth-session';

@Injectable({ providedIn: 'root' })
export class AdminSession extends AuthSession<AdminProfile> {
  constructor() {
    super('admin', inject(AdminAuthApi));
  }

  /** Effective permissions as reported by the backend. UI hint only: the server authorises. */
  has(permission: string): boolean {
    return this.profile()?.permissions.includes(permission) ?? false;
  }
}
