import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import {
  adminMe,
  customerMe,
  fail,
  grant,
  httpProviders,
  next,
  none,
  ok,
} from '../../../testing/http';
import { AdminSession } from './admin-session';
import { CustomerSession } from './customer-session';

const credentials = { email: 'test@example.test', password: 'fixture-password' };

describe.each([
  { realm: 'admin', type: AdminSession, profile: '/admin/auth/me', body: adminMe(['audit.read']) },
  { realm: 'customer', type: CustomerSession, profile: '/customer/profile', body: customerMe },
])('$realm session', ({ realm, type, profile, body }) => {
  const url = (action: string) => `/${realm}/auth/${action}`;
  let session: AdminSession | CustomerSession;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: httpProviders });
    session = TestBed.inject<AdminSession | CustomerSession>(type as typeof CustomerSession);
  });

  afterEach(() => vi.restoreAllMocks());

  async function signIn(token = 't1') {
    const done = session.login(credentials);
    (await next(url('login'))).flush(grant(token));
    (await next(profile)).flush(body);
    await done;
  }

  it('logs in without sending a token and loads the profile with it', async () => {
    const done = session.login(credentials);
    const login = await next(url('login'));
    expect(login.request.headers.has('Authorization')).toBe(false);
    expect(login.request.headers.get('X-CRT-CSRF')).toBe('1');
    expect(login.request.headers.has('Origin')).toBe(false);
    login.flush(grant('t1'));

    const me = await next(profile);
    expect(me.request.headers.get('Authorization')).toBe('Bearer t1');
    expect(me.request.headers.has('X-CRT-CSRF')).toBe(false);
    me.flush(body);
    await done;

    expect(session.status()).toBe('authenticated');
  });

  it('stays signed out after rejected credentials, without trying to refresh', async () => {
    const done = session.login(credentials).catch((error: unknown) => error);
    fail(await next(url('login')), 401);

    expect(await done).toMatchObject({ kind: 'authentication' });
    expect(session.isAuthenticated()).toBe(false);
    await none(url('refresh'));
  });

  it('restores from the refresh cookie once, even if asked twice', async () => {
    const both = Promise.all([session.restore(), session.restore()]);
    (await next(url('refresh'))).flush(grant('t1'));
    (await next(profile)).flush(body);
    await both;

    expect(session.status()).toBe('authenticated');
  });

  it.each([
    [401, 'anonymous'],
    [403, 'unavailable'],
    [429, 'unavailable'],
    [500, 'unavailable'],
  ])('restore answered with %i ends up %s', async (status, expected) => {
    const done = session.restore();
    fail(await next(url('refresh')), status);
    await done;

    expect(session.status()).toBe(expected);
  });

  it('logs out and forgets the token', async () => {
    await signIn();
    const done = session.logout();
    const logout = await next(url('logout'));
    expect(logout.request.headers.get('Authorization')).toBe('Bearer t1');
    logout.flush(ok({ accepted: true }));
    await done;

    expect(session.status()).toBe('anonymous');
    expect(session.accessToken()).toBeNull();
  });

  it('keeps the session when logout cannot reach the server', async () => {
    await signIn();
    const done = session.logout().catch((error: unknown) => error);
    fail(await next(url('logout')), 500);

    expect(await done).toMatchObject({ kind: 'server' });
    expect(session.isAuthenticated()).toBe(true);
  });

  it('refreshes a stale token to log out and repeats the rejected call once', async () => {
    await signIn();
    const done = session.logout();
    fail(await next(url('logout')), 401);
    (await next(url('refresh'))).flush(grant('t2'));
    const retry = await next(url('logout'));
    expect(retry.request.headers.get('Authorization')).toBe('Bearer t2');
    retry.flush(ok({ accepted: true }));
    await done;

    expect(session.status()).toBe('anonymous');
  });

  it('refreshes before sending a request with an expiring token', async () => {
    await signIn();
    vi.spyOn(Date, 'now').mockReturnValue(Date.now() + 290_000);
    const done = session.ensureFresh();
    (await next(url('refresh'))).flush(grant('t2'));

    expect(await done).toBe('t2');
  });

  it('expires when the refresh is rejected', async () => {
    await signIn();
    const done = session.refresh().catch((error: unknown) => error);
    fail(await next(url('refresh')), 401);
    await done;

    expect(session.status()).toBe('expired');
    expect(session.profile()).toBeNull();
  });

  it('does not revive a session closed while a refresh was in flight', async () => {
    await signIn();
    const refresh = session.refresh().catch((error: unknown) => error);
    const pending = await next(url('refresh'));

    // Another path closes the session before the response arrives.
    const logout = session.logout();
    fail(await next(url('logout')), 401);
    (await next(url('refresh'))).flush(grant('t3'));
    (await next(url('logout'))).flush(ok({ accepted: true }));
    await logout;
    pending.flush(grant('late'));
    await refresh;

    expect(session.status()).toBe('anonymous');
    expect(session.accessToken()).toBeNull();
  });
});

describe('admin and customer sessions', () => {
  it('are independent: closing one leaves the other untouched', async () => {
    TestBed.configureTestingModule({ providers: httpProviders });
    const admin = TestBed.inject(AdminSession);
    const customer = TestBed.inject(CustomerSession);

    const a = admin.login(credentials);
    (await next('/admin/auth/login')).flush(grant('admin-token'));
    (await next('/admin/auth/me')).flush(adminMe(['audit.read']));
    await a;
    const c = customer.login(credentials);
    (await next('/customer/auth/login')).flush(grant('customer-token'));
    const me = await next('/customer/profile');
    expect(me.request.headers.get('Authorization')).toBe('Bearer customer-token');
    me.flush(customerMe);
    await c;

    const out = admin.logout();
    (await next('/admin/auth/logout')).flush(ok({ accepted: true }));
    await out;

    expect(admin.isAuthenticated()).toBe(false);
    expect(customer.accessToken()).toBe('customer-token');
    expect(admin.has('audit.read')).toBe(false);
  });
});
