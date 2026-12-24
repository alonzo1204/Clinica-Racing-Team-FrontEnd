import {
  HttpClient,
  HttpContext,
  HttpEventType,
  HttpHeaders,
  HttpParams,
} from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { filter, map, Observable } from 'rxjs';
import { API_BASE_URL } from '@core/config/api-base-url';
import { authMode, TIMEOUT_MS } from '@core/http/api-context';
import { ApiError } from '@core/http/api-error';
import { CSRF_VALUE } from './api-response';
import {
  AccessGrant,
  Participation,
  PaymentOptions,
  Purchase,
  ReceiptData,
  toOptions,
  toParticipation,
  toPurchase,
} from './checkout.models';

export interface GuestProfile {
  firstName: string;
  lastName: string;
  country: string;
  email: string;
  phone?: string;
  documentType?: 'DNI' | 'PASSPORT' | 'CE';
  documentNumber?: string;
}

export interface Order {
  units: number;
  termsId: string;
  accepted: true;
  idempotencyKey: string;
  guest?: GuestProfile;
}

export type ContactChannel = 'EMAIL_LINK' | 'EMAIL_OTP' | 'SMS_OTP';

interface Envelope {
  data?: unknown;
}

/**
 * Checkout calls, written by hand because three credential schemes are involved (`Bearer`,
 * `Guest`, `Purchase`) and the caller must choose one explicitly. The interceptor never replaces
 * an explicit `Authorization`, so no request here is refreshed and replayed by itself.
 *
 * Provided by the checkout routes together with an XHR client, for real upload progress.
 */
@Injectable()
export class CheckoutApi {
  private readonly http = inject(HttpClient);
  private readonly base = inject(API_BASE_URL);

  options(slug: string): Observable<PaymentOptions> {
    return this.http
      .get<Envelope>(`${this.raffle(slug)}/payment-methods`, { transferCache: false })
      .pipe(map(({ data }) => toOptions(this.base, data)));
  }

  guestSession(slug: string): Observable<string> {
    return this.post(`${this.raffle(slug)}/guest-session`, {}).pipe(
      map((data) => {
        const token = (data as { token?: unknown } | null)?.token;
        if (typeof token !== 'string') throw new ApiError('server');
        return token;
      }),
    );
  }

  buy(slug: string, authorization: string, order: Order): Observable<Purchase> {
    return this.post(`${this.raffle(slug)}/purchases`, order, authorization).pipe(map(toPurchase));
  }

  purchase(id: string, authorization: string): Observable<Purchase> {
    return this.get(this.order(id), authorization).pipe(map(toPurchase));
  }

  /** Members only: purchases of one raffle that still need something from the buyer. */
  pending(eventId: string, authorization: string): Observable<Purchase | null> {
    const params = new HttpParams().set('eventId', eventId).set('pageSize', 20);
    return this.get(`${this.base}/customer/purchases`, authorization, params).pipe(
      map((data) => {
        const items = (data as { items?: unknown[] } | null)?.items ?? [];
        const open = ['PENDING_PAYMENT', 'PAYMENT_REJECTED', 'UNDER_REVIEW'];
        return items.map(toPurchase).find((item) => open.includes(item.status)) ?? null;
      }),
    );
  }

  cancel(id: string, authorization: string, version: number): Observable<Purchase> {
    return this.post(`${this.order(id)}/cancel`, { version }, authorization).pipe(map(toPurchase));
  }

  /** The image travels as the raw body; the server checks its real type and size. */
  submitReceipt(
    id: string,
    authorization: string,
    data: ReceiptData,
    file: File,
  ): Observable<{ progress: number; purchase: Purchase | null }> {
    return this.http
      .post<Envelope>(`${this.order(id)}/attempts`, file, {
        headers: headers(authorization)
          .set('Content-Type', file.type)
          .set('X-Purchase-Version', String(data.version))
          .set('X-Method-Id', data.methodId)
          .set('X-Amount', data.amount)
          .set('X-Reference', data.reference)
          .set('X-Operation-At', data.operationAt),
        context: new HttpContext().set(TIMEOUT_MS, 120_000),
        observe: 'events',
        reportProgress: true,
        transferCache: false,
      })
      .pipe(
        filter(
          (event) =>
            event.type === HttpEventType.UploadProgress || event.type === HttpEventType.Response,
        ),
        map((event) => {
          if (event.type === HttpEventType.Response) {
            return { progress: 100, purchase: toPurchase(event.body?.data) };
          }
          const sent = event.type === HttpEventType.UploadProgress ? event : null;
          const total = sent?.total ?? file.size;
          return { progress: Math.round((100 * (sent?.loaded ?? 0)) / total), purchase: null };
        }),
      );
  }

  tickets(id: string, authorization: string, page = 1): Observable<Participation> {
    const params = new HttpParams().set('page', page).set('pageSize', 100);
    return this.get(`${this.order(id)}/tickets`, authorization, params).pipe(map(toParticipation));
  }

  /** Always answers "accepted": it never says whether the purchase exists. */
  requestAccess(code: string, channel: ContactChannel): Observable<void> {
    return this.post(`${this.base}/customer/access/request`, { code, channel }).pipe(
      map(() => undefined),
    );
  }

  exchange(code: string, channel: ContactChannel, proof: string): Observable<AccessGrant> {
    return this.post(`${this.base}/customer/access/exchange`, { code, channel, proof }).pipe(
      map((data) => {
        const grant = data as Partial<AccessGrant> | null;
        if (typeof grant?.purchaseId !== 'string' || typeof grant.token !== 'string') {
          throw new ApiError('server');
        }
        return { purchaseId: grant.purchaseId, token: grant.token };
      }),
    );
  }

  private raffle(slug: string) {
    return `${this.base}/public/raffles/${encodeURIComponent(slug)}`;
  }

  private order(id: string) {
    return `${this.base}/customer/purchases/${encodeURIComponent(id)}`;
  }

  private get(url: string, authorization: string, params?: HttpParams) {
    return this.http
      .get<Envelope>(url, { params, headers: headers(authorization), transferCache: false })
      .pipe(map(({ data }) => data));
  }

  private post(url: string, body: unknown, authorization?: string) {
    return this.http
      .post<Envelope>(url, body, {
        headers: headers(authorization),
        context: authorization ? new HttpContext() : authMode('anonymous'),
      })
      .pipe(map(({ data }) => data));
  }
}

function headers(authorization?: string) {
  const base = new HttpHeaders({ 'X-CRT-CSRF': CSRF_VALUE });
  return authorization ? base.set('Authorization', authorization) : base;
}
