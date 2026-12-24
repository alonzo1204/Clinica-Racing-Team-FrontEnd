import { Environment } from './environment.model';

/** Development. `proxy.conf.json` forwards /api to the local backend. */
export const environment: Environment = {
  production: false,
  apiBaseUrl: '/api/v1',
};
