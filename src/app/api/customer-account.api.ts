import { inject, Injectable } from '@angular/core';
import { from, map, Observable, switchMap } from 'rxjs';
import { CustomerSession } from '@core/auth/customer-session';
import { authMode } from '@core/http/api-context';
import { BROWSER_ORIGIN as O, CSRF_VALUE as C } from './api-response';
import { DefaultService } from './generated/account/api/default.service';

export type MailChannel = 'EMAIL_LINK' | 'EMAIL_OTP';

export interface Activation {
  channel: MailChannel;
  proof: string;
  password: string;
  profile: {
    firstName: string;
    lastName: string;
    country: string;
    email: string;
    phone?: string;
    documentType?: 'DNI' | 'PASSPORT' | 'CE';
    documentNumber?: string;
  };
}

export interface ContactRequest {
  purpose: 'EMAIL_VERIFICATION' | 'PHONE_VERIFICATION' | 'EMAIL_CHANGE' | 'PHONE_CHANGE';
  channel: MailChannel | 'SMS_OTP';
  newEmail?: string;
  newPhone?: string;
  currentPassword?: string;
}

/** The server never says whether an account exists or whether a message was really sent. */
@Injectable({ providedIn: 'root' })
export class CustomerAccountApi {
  private readonly api = inject(DefaultService);
  private readonly session = inject(CustomerSession);

  register(email: string, channel: MailChannel) {
    return done(
      this.api.customerAuthRegisterPost(O, C, { email, channel }, 'body', false, anonymous()),
    );
  }

  activate(body: Activation) {
    return done(this.api.customerAuthActivatePost(O, C, body, 'body', false, anonymous()));
  }

  forgot(email: string, channel: MailChannel) {
    return done(
      this.api.customerAuthForgotPost(O, C, { email, channel }, 'body', false, anonymous()),
    );
  }

  recover(body: { email: string; channel: MailChannel; password: string; proof: string }) {
    return done(this.api.customerAuthRecoverPost(O, C, body, 'body', false, anonymous()));
  }

  changePassword(currentPassword: string, password: string) {
    return this.member((options) =>
      this.api.customerAuthChangePasswordPost(
        O,
        C,
        { currentPassword, password },
        'body',
        false,
        options,
      ),
    );
  }

  revokeAll() {
    return this.member((options) =>
      this.api.customerAuthRevokeAllPost(O, C, 'body', false, options),
    );
  }

  requestContact(body: ContactRequest) {
    return this.member((options) =>
      this.api.customerAuthVerificationRequestPost(O, C, body, 'body', false, options),
    );
  }

  confirmContact(body: ContactRequest & { proof: string }) {
    return this.member((options) =>
      this.api.customerAuthVerificationConfirmPost(O, C, body, 'body', false, options),
    );
  }

  /**
   * Here a 401 usually means a wrong code or password, not a dead session: the token is renewed
   * beforehand and the request must not trigger the interceptor's refresh.
   */
  private member(
    call: (options: ReturnType<typeof attached>) => Observable<unknown>,
  ): Observable<void> {
    return from(this.session.ensureFresh()).pipe(switchMap(() => done(call(attached()))));
  }
}

const anonymous = () => ({ context: authMode('anonymous'), transferCache: false });
const attached = () => ({ context: authMode('attach-only'), transferCache: false });
const done = (source: Observable<unknown>) => source.pipe(map(() => undefined));
