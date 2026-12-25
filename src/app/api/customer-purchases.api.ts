import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { API_BASE_URL } from '@core/config/api-base-url';
import { ApiError } from '@core/http/api-error';
import { dateTime } from '@shared/util/format';
import { Purchase, PurchaseStatus, toPurchase } from './checkout.models';

export interface OwnPurchase extends Purchase {
  readonly eventId: string;
  readonly createdOn: string | null;
  readonly expiresOn: string | null;
  /** State of the latest payment evidence, when one was sent. */
  readonly payment: string | null;
}

export interface TicketSheet {
  readonly raffle: string;
  readonly status: PurchaseStatus;
  readonly confirmedOn: string | null;
  /** State of the confirmation notice. "Sent" never means received. */
  readonly delivery: string | null;
  /** Issued tickets that the server has not listed yet (legacy allocation). */
  readonly legacyPending: number;
  readonly tickets: readonly { id: string; code: string }[];
  readonly hasNext: boolean;
}

export interface PurchasePage {
  readonly items: readonly OwnPurchase[];
  readonly hasNext: boolean;
}

export const PURCHASE_PAGE_SIZE = 10;
export const TICKET_PAGE_SIZE = 100;

const PAYMENT: Record<string, string> = {
  SUBMITTED: 'Comprobante enviado',
  UNDER_REVIEW: 'Comprobante en revisión',
  REJECTED: 'Comprobante rechazado',
  APPROVED: 'Pago aprobado',
};

const DELIVERY: Record<string, string> = {
  PENDING: 'Aviso pendiente de envío',
  SENDING: 'Aviso enviándose',
  SENT: 'Aviso enviado (no confirma que lo hayas recibido)',
  TEMPORARY: 'El envío falló y se volverá a intentar',
  PERMANENT: 'No se pudo enviar el aviso',
  DISABLED: 'El envío de avisos no está disponible',
  UNCERTAIN: 'No se sabe si el aviso salió',
};

type Dto = Record<string, unknown>;
const object = (value: unknown): Dto => (value && typeof value === 'object' ? (value as Dto) : {});
const text = (value: unknown) => (typeof value === 'string' ? value : '');

export function toOwnPurchase(value: unknown): OwnPurchase {
  const dto = object(value);
  const attempts = Array.isArray(dto['attempts']) ? dto['attempts'] : [];
  return {
    ...toPurchase(value),
    eventId: text(dto['eventId']),
    createdOn: dateTime(dto['createdAt']),
    expiresOn: dateTime(dto['expiresAt']),
    payment: PAYMENT[text(object(attempts[0])['status'])] ?? null,
  };
}

export function toTicketSheet(value: unknown): TicketSheet {
  const dto = object(value);
  const status = dto['status'];
  const tickets = dto['tickets'];
  if (typeof status !== 'string' || !Array.isArray(tickets)) throw new ApiError('server');
  return {
    raffle: text(dto['event']),
    status: status as PurchaseStatus,
    confirmedOn: dateTime(dto['confirmedAt']),
    delivery: DELIVERY[text(dto['deliveryStatus'])] ?? null,
    legacyPending: Number(dto['legacyPending']) > 0 ? Number(dto['legacyPending']) : 0,
    // Numbers exist only when the backend issued them.
    tickets: tickets.flatMap((item) => {
      const { id, code } = object(item);
      return typeof id === 'string' && typeof code === 'string' ? [{ id, code }] : [];
    }),
    hasNext: tickets.length === TICKET_PAGE_SIZE,
  };
}

interface Envelope {
  data?: unknown;
}

/**
 * The signed in customer's own purchases. The interceptor adds the session token and CSRF header,
 * and the backend checks ownership on every call.
 */
@Injectable({ providedIn: 'root' })
export class CustomerPurchasesApi {
  private readonly http = inject(HttpClient);
  private readonly base = inject(API_BASE_URL);

  list(query: { page: number; status?: string; eventId?: string }): Observable<PurchasePage> {
    let params = new HttpParams().set('page', query.page).set('pageSize', PURCHASE_PAGE_SIZE);
    if (query.status) params = params.set('status', query.status);
    if (query.eventId) params = params.set('eventId', query.eventId);
    return this.get(`${this.base}/customer/purchases`, params).pipe(
      map((data) => {
        const items = object(data)['items'];
        if (!Array.isArray(items)) throw new ApiError('server');
        return {
          items: items.map(toOwnPurchase),
          hasNext: items.length === PURCHASE_PAGE_SIZE,
        };
      }),
    );
  }

  detail(id: string): Observable<OwnPurchase> {
    return this.get(this.order(id)).pipe(map(toOwnPurchase));
  }

  tickets(id: string, page = 1): Observable<TicketSheet> {
    const params = new HttpParams().set('page', page).set('pageSize', TICKET_PAGE_SIZE);
    return this.get(`${this.order(id)}/tickets`, params).pipe(map(toTicketSheet));
  }

  cancel(id: string, version: number): Observable<OwnPurchase> {
    return this.post(`${this.order(id)}/cancel`, { version }).pipe(map(toOwnPurchase));
  }

  /** Queues another notice to the original contact. Accepted is not delivered. */
  resend(id: string, idempotencyKey: string): Observable<unknown> {
    return this.post(`${this.order(id)}/resend`, { idempotencyKey });
  }

  requestClaim(id: string): Observable<unknown> {
    return this.post(`${this.order(id)}/claim/request`, { channel: 'EMAIL_OTP' });
  }

  confirmClaim(id: string, proof: string): Observable<unknown> {
    return this.post(`${this.order(id)}/claim/confirm`, { channel: 'EMAIL_OTP', proof });
  }

  private order(id: string) {
    return `${this.base}/customer/purchases/${encodeURIComponent(id)}`;
  }

  private get(url: string, params?: HttpParams) {
    return this.http
      .get<Envelope>(url, { params, transferCache: false })
      .pipe(map(({ data }) => data));
  }

  private post(url: string, body: unknown) {
    return this.http.post<Envelope>(url, body).pipe(map(({ data }) => data));
  }
}
