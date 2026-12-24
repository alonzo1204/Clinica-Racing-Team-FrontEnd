import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { CustomerSession } from '@core/auth/customer-session';
import { customerMe, fail, grant, httpProviders, next, none, ok } from '../../testing/http';
import { CustomerAccountApi } from './customer-account.api';

describe('customer account adapter', () => {
  let session: CustomerSession;
  let api: CustomerAccountApi;

  beforeEach(async () => {
    TestBed.configureTestingModule({ providers: httpProviders });
    session = TestBed.inject(CustomerSession);
    api = TestBed.inject(CustomerAccountApi);
    const done = session.login({ email: 'a@example.test', password: 'fixture-password' });
    (await next('/customer/auth/login')).flush(grant('t1'));
    (await next('/customer/profile')).flush(customerMe);
    await done;
  });

  it('keeps the session and does not refresh when a code is rejected', async () => {
    const result = firstValueFrom(
      api.confirmContact({
        purpose: 'EMAIL_VERIFICATION',
        channel: 'EMAIL_OTP',
        proof: '000000',
      }),
    ).catch((error: unknown) => error);

    const request = await next('/customer/auth/verification/confirm');
    expect(request.request.headers.get('Authorization')).toBe('Bearer t1');
    fail(request, 401);

    expect(await result).toMatchObject({ kind: 'authentication' });
    await none('/customer/auth/refresh');
    expect(session.isAuthenticated()).toBe(true);
  });

  it('sends registration without any token', async () => {
    const result = firstValueFrom(api.register('b@example.test', 'EMAIL_OTP'));

    const request = await next('/customer/auth/register');
    expect(request.request.headers.has('Authorization')).toBe(false);
    request.flush(ok({ accepted: true }), { status: 202, statusText: 'Accepted' });
    await result;
  });

  it('forgets the session without calling logout when the server already revoked it', async () => {
    session.discard();

    expect(session.isAuthenticated()).toBe(false);
    expect(session.accessToken()).toBeNull();
    await none('/customer/auth/logout');
  });
});
