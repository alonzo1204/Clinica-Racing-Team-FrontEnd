/**
 * Runtime configuration of the Node server, read from the environment only. An invalid value is
 * never used; in production the server refuses to start instead.
 */
export interface ServerConfig {
  readonly port: number;
  readonly appEnv: 'development' | 'staging' | 'production';
  readonly apiOrigin: string | null;
  readonly siteOrigin: string | null;
  /** Forward `/api/v1` to the API from this process, when no reverse proxy does it. */
  readonly apiProxy: boolean;
  /** Header in which the platform in front of this server reports the visitor address. */
  readonly clientIpHeader: string | null;
  readonly hstsMaxAge: number;
  readonly maintenance: boolean;
}

type Env = Readonly<Record<string, string | undefined>>;

/** Plain HTTP is only acceptable where the traffic cannot leave the machine or private network. */
const isPrivateHost = (host: string) =>
  host === 'localhost' || host === '127.0.0.1' || host.endsWith('.railway.internal');

function origin(env: Env, name: string, problems: string[]): string | null {
  const value = env[name];
  if (!value) return null;
  try {
    const url = new URL(value);
    const secure =
      url.protocol === 'https:' || (url.protocol === 'http:' && isPrivateHost(url.hostname));
    const bare = url.pathname === '/' && !url.search && !url.hash;
    if (secure && bare && !url.username && !url.password) return url.origin;
  } catch {
    // Reported below.
  }
  problems.push(`${name} must be an https origin without path or credentials.`);
  return null;
}

function flag(env: Env, name: string, problems: string[]): boolean {
  const value = env[name];
  if (!value || value === 'false') return false;
  if (value === 'true') return true;
  problems.push(`${name} must be "true" or "false".`);
  return false;
}

function integer(env: Env, name: string, fallback: number, max: number, problems: string[]) {
  const value = env[name];
  if (!value) return fallback;
  const number = Number(value);
  if (/^\d+$/.test(value) && number <= max) return number;
  problems.push(`${name} must be a whole number up to ${max}.`);
  return fallback;
}

/** `problems` never repeats a value, so it can be printed without leaking anything. */
export function readServerConfig(env: Env): { config: ServerConfig; problems: string[] } {
  const problems: string[] = [];
  const declared = env['APP_ENV'] ?? 'production';
  const appEnv =
    declared === 'development' || declared === 'staging' || declared === 'production'
      ? declared
      : 'production';
  if (appEnv !== declared) problems.push('APP_ENV must be development, staging or production.');

  const header = env['CLIENT_IP_HEADER']?.toLowerCase() || null;
  if (header && !/^[a-z0-9-]+$/.test(header)) problems.push('CLIENT_IP_HEADER is not a header.');

  const config: ServerConfig = {
    port: integer(env, 'PORT', 4000, 65535, problems),
    appEnv,
    apiOrigin: origin(env, 'CRT_API_ORIGIN', problems),
    siteOrigin: origin(env, 'PUBLIC_SITE_ORIGIN', problems),
    apiProxy: flag(env, 'API_PROXY', problems),
    clientIpHeader: header && /^[a-z0-9-]+$/.test(header) ? header : null,
    hstsMaxAge: integer(env, 'HSTS_MAX_AGE', 0, 63_072_000, problems),
    maintenance: flag(env, 'MAINTENANCE_MODE', problems),
  };

  if (env['NODE_ENV'] === 'production') {
    if (!env['CRT_API_ORIGIN']) problems.push('CRT_API_ORIGIN is required.');
    if (appEnv === 'production' && !env['PUBLIC_SITE_ORIGIN']) {
      problems.push('PUBLIC_SITE_ORIGIN is required.');
    }
    const hosts = env['NG_ALLOWED_HOSTS']?.split(',').map((host) => host.trim()) ?? [];
    if (!hosts.some(Boolean) || hosts.includes('*')) {
      problems.push('NG_ALLOWED_HOSTS must list the accepted host names.');
    }
  }
  return { config, problems };
}
