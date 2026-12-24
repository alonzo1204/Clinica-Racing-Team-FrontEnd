import { HttpContext, HttpContextToken } from '@angular/common/http';

/**
 * - `auto`: attach the realm token, refreshing it when needed.
 * - `attach-only`: attach it if present, never refresh (logout runs inside the session lock).
 * - `anonymous`: never attach a token (login and refresh).
 */
export type AuthMode = 'auto' | 'attach-only' | 'anonymous';

export const AUTH_MODE = new HttpContextToken<AuthMode>(() => 'auto');
export const TIMEOUT_MS = new HttpContextToken(() => 15_000);
/** Extra attempts for safe methods only. Mutations are never retried. */
export const MAX_RETRIES = new HttpContextToken(() => 2);

export const authMode = (mode: AuthMode) => new HttpContext().set(AUTH_MODE, mode);
