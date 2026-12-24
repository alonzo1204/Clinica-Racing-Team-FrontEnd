import { Environment } from './environment.model';

/** Production. Public values only: everything here ships to the browser. */
export const environment: Environment = {
  production: true,
  // Same origin through a reverse proxy; the backend refresh cookies are SameSite=Strict.
  apiBaseUrl: '/api/v1',
};
