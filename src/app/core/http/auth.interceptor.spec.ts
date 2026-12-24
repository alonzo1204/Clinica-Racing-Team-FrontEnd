import { HttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { AdminSession } from '@core/auth/admin-session';
import { adminMe, fail, grant, httpProviders, next, none } from '../../../testing/http';
import { HttpTestingController } from '@angular/common/http/testing';

describe('HTTP pipeline', () => {
  let http: HttpClient;
  let session: AdminSession;

  beforeEach(async () => {
    TestBed.configureTestingModule({ providers: httpProviders });
    http = TestBed.inject(HttpClient);
    session = TestBed.inject(AdminSession);
    const done = session.login({ email: 'test@example.test', password: 'fixture-password' });
    (await next('/admin/auth/login')).flush(grant('t1'));
    (await next('/admin/auth/me')).flush(adminMe());
    await done;
  });

  afterEach(() => TestBed.inject(HttpTestingController).verify());

  const get = (path: string) => firstValueFrom(http.get(path)).catch((error: unknown) => error);
  const post = (path: string) =>
    firstValueFrom(http.post(path, {})).catch((error: unknown) => error);

  it.each([
    'https://evil.example/api/v1/admin/auth/me',
    '//evil.example/api/v1/admin/x',
    '/api/v1/admin/../../../other',
  ])('adds no credentials to %s', async (url) => {
    void get(url);
    const [request] = TestBed.inject(HttpTestingController).match(() => true);

    expect(request.request.headers.has('Authorization')).toBe(false);
    request.flush({});
  });

  it('sends neither token nor cookies to public endpoints', async () => {
    void get('/api/v1/public/settings');
    const request = await next('/public/settings');

    expect(request.request.headers.has('Authorization')).toBe(false);
    expect(request.request.credentials).toBe('omit');
    request.flush({});
  });

  it('never gives the admin token to a customer endpoint', async () => {
    void get('/api/v1/customer/purchases');
    const request = await next('/customer/purchases');

    expect(request.request.headers.has('Authorization')).toBe(false);
    request.flush({});
  });

  it('shares one refresh among simultaneous 401 responses and retries once', async () => {
    const first = get('/api/v1/admin/a');
    const second = get('/api/v1/admin/b');
    const a = await next('/admin/a');
    const b = await next('/admin/b');
    fail(a, 401);
    fail(b, 401);
    (await next('/admin/auth/refresh')).flush(grant('t2'));

    for (const path of ['/admin/a', '/admin/b']) {
      const retry = await next(path);
      expect(retry.request.headers.get('Authorization')).toBe('Bearer t2');
      retry.flush({ path });
    }
    expect(await first).toEqual({ path: '/admin/a' });
    expect(await second).toEqual({ path: '/admin/b' });
  });

  it('retries a late 401 with the already renewed token instead of refreshing again', async () => {
    void get('/api/v1/admin/slow');
    const slow = await next('/admin/slow');
    const refreshed = session.refresh();
    (await next('/admin/auth/refresh')).flush(grant('t2'));
    await refreshed;

    fail(slow, 401);
    const retry = await next('/admin/slow');
    expect(retry.request.headers.get('Authorization')).toBe('Bearer t2');
    retry.flush({});
    await none('/admin/auth/refresh');
  });

  it('does not loop when the retry is rejected too', async () => {
    const done = get('/api/v1/admin/a');
    fail(await next('/admin/a'), 401);
    (await next('/admin/auth/refresh')).flush(grant('t2'));
    fail(await next('/admin/a'), 401);

    expect(await done).toMatchObject({ kind: 'authentication' });
    await none('/admin/auth/refresh');
  });

  it('renews the session after a rejected mutation but never replays it', async () => {
    const done = post('/api/v1/admin/things');
    const request = await next('/admin/things');
    expect(request.request.headers.get('X-CRT-CSRF')).toBe('1');
    fail(request, 401);
    (await next('/admin/auth/refresh')).flush(grant('t2'));

    expect(await done).toMatchObject({ kind: 'authentication' });
    await none('/admin/things');
  });

  it('cancels pending requests and expires when the refresh fails', async () => {
    const hanging = get('/api/v1/admin/hanging');
    const pending = await next('/admin/hanging');
    const done = get('/api/v1/admin/a');
    fail(await next('/admin/a'), 401);
    fail(await next('/admin/auth/refresh'), 401);

    expect(await done).toMatchObject({ kind: 'authentication' });
    expect(await hanging).toMatchObject({ kind: 'authentication' });
    expect(pending.cancelled).toBe(true);
    expect(session.status()).toBe('expired');
  });

  it.each([
    [400, 'validation'],
    [403, 'authorization'],
    [409, 'conflict'],
    [429, 'rate-limit'],
    [500, 'server'],
  ])('maps %i to %s with no refresh, retry or backend detail', async (status, kind) => {
    const done = get('/api/v1/admin/a');
    fail(await next('/admin/a'), status);
    const error = await done;

    expect(error).toMatchObject({ kind, status, code: 'X' });
    expect(String((error as Error).message)).not.toContain('internal detail');
    await none('/admin/auth/refresh');
    await none('/admin/a');
    expect(session.isAuthenticated()).toBe(true);
  });

  it('retries safe requests on a gateway error, and mutations never', async () => {
    const read = get('/api/v1/admin/a');
    fail(await next('/admin/a'), 503);
    await new Promise((resolve) => setTimeout(resolve, 350));
    (await next('/admin/a')).flush({ again: true });
    expect(await read).toEqual({ again: true });

    const write = post('/api/v1/admin/b');
    fail(await next('/admin/b'), 503);
    expect(await write).toMatchObject({ kind: 'server' });
    await new Promise((resolve) => setTimeout(resolve, 350));
    await none('/admin/b');
  });
});
