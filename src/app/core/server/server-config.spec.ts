import { assetCacheControl, isPrivatePath, routeShape } from './security-headers';
import { readServerConfig } from './server-config';

describe('server configuration', () => {
  const valid = {
    NODE_ENV: 'production',
    CRT_API_ORIGIN: 'https://api.example.test',
    PUBLIC_SITE_ORIGIN: 'https://www.example.test',
    NG_ALLOWED_HOSTS: 'www.example.test',
  };

  it('accepts a complete production configuration', () => {
    const { config, problems } = readServerConfig(valid);
    expect(problems).toEqual([]);
    expect(config).toMatchObject({ port: 4000, appEnv: 'production', apiProxy: false });
  });

  it('never uses an insecure or malformed value', () => {
    const { config, problems } = readServerConfig({
      ...valid,
      CRT_API_ORIGIN: 'http://api.example.test',
      PUBLIC_SITE_ORIGIN: 'https://user:pass@www.example.test',
      API_PROXY: 'yes',
      PORT: '99999',
    });
    expect(config.apiOrigin).toBeNull();
    expect(config.siteOrigin).toBeNull();
    expect(config.apiProxy).toBe(false);
    expect(config.port).toBe(4000);
    expect(problems).toHaveLength(4);
    expect(problems.join()).not.toContain('pass@');
  });

  it('allows plain HTTP only inside the machine or the private network', () => {
    for (const origin of ['http://127.0.0.1:3000', 'http://backend.railway.internal:3000']) {
      expect(readServerConfig({ CRT_API_ORIGIN: origin }).config.apiOrigin).toBe(origin);
    }
  });

  it('keeps private pages and identifiers out of caches and logs', () => {
    expect(isPrivatePath('/sorteos/uno/comprar')).toBe(true);
    expect(isPrivatePath('/sorteos/uno')).toBe(false);
    expect(assetCacheControl('/browser/main-F7FGZZIJ.js')).toContain('immutable');
    expect(assetCacheControl('/browser/favicon.png')).not.toContain('immutable');
    expect(routeShape('/api/v1/customer/purchases/00000000-0000-4000-8000-000000000001?q=a')).toBe(
      '/api/v1/customer/purchases/:id',
    );
  });
});
