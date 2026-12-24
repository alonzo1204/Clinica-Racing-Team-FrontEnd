import { Environment } from './environment.model';

/** Development. `proxy.conf.mjs` forwards /api to CRT_API_ORIGIN or the local backend. */
export const environment: Environment = {
  production: false,
  apiBaseUrl: '/api/v1',
};
