import { ApiError } from '@core/http/api-error';
import { TokenGrant } from '@core/auth/auth-api';

/** The generated types are looser than the contract (`string | null`), so grants are checked. */
export function toGrant(data: { accessToken: string | null; expiresIn: unknown }): TokenGrant {
  const { accessToken, expiresIn } = data;
  if (!accessToken || typeof expiresIn !== 'number') throw new ApiError('server');
  return { accessToken, expiresIn };
}

/**
 * Header parameters the generated methods require. The auth interceptor drops `Origin`
 * (browser controlled) and sets the CSRF header itself.
 */
export const BROWSER_ORIGIN = '';
export const CSRF_VALUE = '1';
