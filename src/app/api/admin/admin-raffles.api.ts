import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { API_BASE_URL } from '@core/config/api-base-url';
import { ApiError } from '@core/http/api-error';
import { BROWSER_ORIGIN as O, CSRF_VALUE as C } from '../api-response';
import { DefaultService } from '../generated/admin-raffles/api/default.service';
import { AdminEndpoint, AdminQuery, AdminRecord } from './admin.models';
import { options, page, record } from './admin-request';

export const RAFFLE_STATES = [
  'DRAFT',
  'SCHEDULED',
  'OPEN',
  'PAUSED',
  'SALES_CLOSED',
  'RECONCILING',
  'READY_TO_DRAW',
  'COMPLETED',
  'CANCELLED',
] as const;
export type RaffleState = (typeof RAFFLE_STATES)[number];
export type Lifecycle = 'schedule' | 'open' | 'pause' | 'resume' | 'close' | 'cancel';
export type ClosingStep = 'reconcile' | 'legacy' | 'freeze' | 'draw' | 'external';
export type PurchaseFilter =
  'PENDING_PAYMENT' | 'UNDER_REVIEW' | 'PAYMENT_REJECTED' | 'EXPIRED' | 'CANCELLED' | 'CONFIRMED';

type Args<M extends keyof DefaultService> = DefaultService[M] extends (...args: infer A) => unknown
  ? A
  : never;

/** The shared editor reads `status`; the raffle publishes it as two separate flags. */
const editorial = (item: AdminRecord): AdminRecord => ({
  ...item,
  status: item['archivedAt'] ? 'ARCHIVED' : item['published'] ? 'PUBLISHED' : 'DRAFT',
});

const data = <T>(source: Observable<{ data?: T }>): Observable<T> =>
  source.pipe(
    map((response) => {
      if (!response.data) throw new ApiError('server');
      return response.data;
    }),
  );

/**
 * Raffle administration. The server decides states, numbers and winners; nothing here computes
 * or repeats any of them.
 */
@Injectable({ providedIn: 'root' })
export class AdminRafflesApi {
  private readonly api = inject(DefaultService);
  private readonly http = inject(HttpClient);
  private readonly base = inject(API_BASE_URL);

  readonly raffles: AdminEndpoint = {
    list: ({ page: number, pageSize, filters }: AdminQuery) =>
      page(
        this.api.adminRafflesGet(
          number,
          pageSize,
          (filters?.['state'] || undefined) as RaffleState | undefined,
          'body',
          false,
          options(),
        ),
      ).pipe(map((result) => ({ ...result, items: result.items.map(editorial) }))),
    get: (id) =>
      record(this.api.adminRafflesIdGet(id, 'body', false, options())).pipe(map(editorial)),
    create: (body) =>
      record(
        this.api.adminRafflesPost(
          O,
          C,
          body as Args<'adminRafflesPost'>[2],
          'body',
          false,
          options(),
        ),
      ).pipe(map(editorial)),
    update: (id, body) =>
      record(
        this.api.adminRafflesIdPatch(
          id,
          O,
          C,
          body as Args<'adminRafflesIdPatch'>[3],
          'body',
          false,
          options(),
        ),
      ).pipe(map(editorial)),
    archive: (id, version) =>
      record(this.api.adminRafflesIdDelete(id, O, C, { version }, 'body', false, options())).pipe(
        map(editorial),
      ),
    publish: (id, version) =>
      record(
        this.api.adminRafflesIdPublishPost(id, O, C, { version }, 'body', false, options()),
      ).pipe(map(editorial)),
    unpublish: (id, version) =>
      record(
        this.api.adminRafflesIdUnpublishPost(id, O, C, { version }, 'body', false, options()),
      ).pipe(map(editorial)),
  };

  detail(id: string) {
    return data(this.api.adminRafflesIdGet(id, 'body', false, options()));
  }

  lifecycle(id: string, action: Lifecycle, version: number): Observable<unknown> {
    const args = [id, O, C, { version }, 'body', false, options()] as const;
    switch (action) {
      case 'schedule':
        return this.api.adminRafflesIdSchedulePost(...args);
      case 'open':
        return this.api.adminRafflesIdOpenPost(...args);
      case 'pause':
        return this.api.adminRafflesIdPausePost(...args);
      case 'resume':
        return this.api.adminRafflesIdResumePost(...args);
      case 'close':
        return this.api.adminRafflesIdClosePost(...args);
      case 'cancel':
        return this.api.adminRafflesIdCancelPost(...args);
    }
  }

  prizes(id: string) {
    return data(this.api.adminRafflesIdPrizesGet(id, 1, 100, 'body', false, options()));
  }

  addPrize(id: string, body: object): Observable<unknown> {
    const prize = body as Args<'adminRafflesIdPrizesPost'>[3];
    return this.api.adminRafflesIdPrizesPost(id, O, C, prize, 'body', false, options());
  }

  editPrize(id: string, prizeId: string, body: object): Observable<unknown> {
    const prize = body as Args<'adminRafflesIdPrizesChildIdPatch'>[4];
    return this.api.adminRafflesIdPrizesChildIdPatch(
      id,
      prizeId,
      O,
      C,
      prize,
      'body',
      false,
      options(),
    );
  }

  archivePrize(
    id: string,
    prizeId: string,
    version: number,
    eventVersion: number,
  ): Observable<unknown> {
    const revision = { version, eventVersion };
    return this.api.adminRafflesIdPrizesChildIdDelete(
      id,
      prizeId,
      O,
      C,
      revision,
      'body',
      false,
      options(),
    );
  }

  terms(id: string) {
    return data(this.api.adminRafflesIdTermsGet(id, 1, 100, 'body', false, options()));
  }

  addTerms(id: string, body: object): Observable<unknown> {
    const terms = body as Args<'adminRafflesIdTermsPost'>[3];
    return this.api.adminRafflesIdTermsPost(id, O, C, terms, 'body', false, options());
  }

  publishTerms(id: string, termsId: string, eventVersion: number): Observable<unknown> {
    return this.api.adminRafflesIdTermsChildIdPublishPost(
      id,
      termsId,
      O,
      C,
      { eventVersion },
      'body',
      false,
      options(),
    );
  }

  closing(id: string) {
    return data(this.api.adminRafflesIdClosingGet(id, 'body', false, options()));
  }

  close(id: string, step: ClosingStep, body: object): Observable<unknown> {
    // The five steps share the envelope; each body is validated by the server.
    return this.http.post(
      `${this.base}/admin/raffles/${encodeURIComponent(id)}/closing/${step}`,
      body,
      options(),
    );
  }

  /** Sanitised by the backend: prize, algorithm, date and ticket code only. */
  resultsCsv(id: string): Observable<Blob> {
    return this.http.get(
      `${this.base}/admin/raffles/${encodeURIComponent(id)}/closing/results.csv`,
      { ...options(), responseType: 'blob' },
    );
  }

  purchases(eventId: string, number: number, status: PurchaseFilter | '') {
    return data(
      this.api.adminPurchasesGet(
        number,
        20,
        eventId,
        status || undefined,
        'body',
        false,
        options(),
      ),
    );
  }

  participants(eventId: string, number: number) {
    return data(
      this.api.adminParticipantsGet(number, 20, eventId, undefined, 'body', false, options()),
    );
  }

  customer(id: string) {
    return data(this.api.adminCustomersIdGet(id, 'body', false, options()));
  }

  ticketSummary(id: string) {
    return data(this.api.adminRafflesIdTicketsSummaryGet(id, 'body', false, options()));
  }

  tickets(id: string, number: number, status: 'AVAILABLE' | 'ASSIGNED' | '') {
    return data(
      this.api.adminRafflesIdTicketsGet(
        id,
        number,
        20,
        status || undefined,
        'body',
        false,
        options(),
      ),
    );
  }

  history(resourceId: string, number: number) {
    return data(
      this.api.adminAuditGet(
        number,
        20,
        undefined,
        undefined,
        undefined,
        resourceId,
        undefined,
        undefined,
        'body',
        false,
        options(),
      ),
    );
  }
}
