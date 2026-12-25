import { HttpClient, HttpContext } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { API_BASE_URL } from '@core/config/api-base-url';
import { ApiError } from '@core/http/api-error';
import { BROWSER_ORIGIN as O, CSRF_VALUE as C } from '../api-response';
import { DefaultService } from '../generated/admin-finance/api/default.service';
import { DefaultService as RaffleService } from '../generated/admin-raffles/api/default.service';
import { options } from './admin-request';

type Args<M extends keyof DefaultService> = DefaultService[M] extends (...args: infer A) => unknown
  ? A
  : never;
type RaffleArgs<M extends keyof RaffleService> = RaffleService[M] extends (
  ...args: infer A
) => unknown
  ? A
  : never;

export type MovementStatus = 'UNMATCHED' | 'REVIEW' | 'CONSUMED' | 'VOIDED';
export type CaseStatus = 'OPEN' | 'REVIEWING' | 'RESOLVED';
export type CaseAction =
  'CLAIM' | 'RELEASE' | 'DISMISS_DUPLICATE' | 'ESCALATED_FOR_REFUND' | 'NO_MATCH_CONFIRMED';
export type VoidReason =
  | 'WRONG_AMOUNT'
  | 'WRONG_REFERENCE'
  | 'WRONG_DESTINATION'
  | 'WRONG_DATE'
  | 'DUPLICATE_ENTRY'
  | 'NOT_IN_STATEMENT';
export type RejectReason =
  'UNREADABLE' | 'INVALID_REFERENCE' | 'WRONG_DESTINATION' | 'AMOUNT_MISMATCH' | 'OTHER';
export type DecisionReason = 'STATEMENT_CHECKED' | 'PROVIDER_PORTAL_CHECKED';
export type Classification =
  | 'MATCHED'
  | 'UNMATCHED'
  | 'DUPLICATE'
  | 'AMBIGUOUS'
  | 'AMOUNT_MISMATCH'
  | 'DESTINATION_MISMATCH'
  | 'LATE_PAYMENT'
  | 'CAPACITY_CONFLICT';

export interface Decision {
  movementId: string;
  purchaseId: string;
  attemptId: string;
  version: number;
  purchaseVersion: number;
  movementVersion: number;
  idempotencyKey: string;
  reason: DecisionReason;
}

export interface DecisionResult {
  classification: Classification;
  /** Only a non null value means the payment was approved. */
  approvalId: string | null;
}

/** The contract publishes no schema for these three reads; every field is checked here. */
export interface Provider {
  code: string;
  status: string;
  reason: string | null;
}

export interface Reconciliation {
  id: string;
  outcome: string;
  explanation: string;
  updatedAt: string;
  amount: string;
  currency: string;
  provider: string | null;
  purchaseId: string | null;
}

export interface Extraction {
  id: string;
  status: string;
  engine: string;
  fields: readonly { name: string; value: string }[];
  duplicateEvidence: boolean;
  similarEvidence: boolean;
  updatedAt: string;
  purchaseId: string | null;
}

type Dto = Record<string, unknown>;
const object = (value: unknown): Dto => (value && typeof value === 'object' ? (value as Dto) : {});
const text = (value: unknown) =>
  typeof value === 'string' || typeof value === 'number' ? String(value) : '';

const items = (source: Observable<unknown>): Observable<Dto[]> =>
  source.pipe(
    map((response) => {
      const list = object(object(response)['data'])['items'];
      if (!Array.isArray(list)) throw new ApiError('server');
      return list.map(object);
    }),
  );

/** OCR output of any shape, shown as plain name and value pairs. */
function extracted(value: unknown) {
  return Object.entries(object(value)).flatMap(([name, field]) => {
    const shown = text(field) || text(object(field)['value']);
    return shown ? [{ name, value: shown }] : [];
  });
}

const data = <T>(source: Observable<{ data?: T }>): Observable<T> =>
  source.pipe(
    map((response) => {
      if (!response.data) throw new ApiError('server');
      return response.data;
    }),
  );

/**
 * Money operations. The server classifies, approves and issues; nothing here matches payments,
 * adds amounts or repeats a mutation.
 */
@Injectable({ providedIn: 'root' })
export class AdminFinanceApi {
  private readonly api = inject(DefaultService);
  private readonly raffles = inject(RaffleService);
  private readonly http = inject(HttpClient);
  private readonly base = inject(API_BASE_URL);

  purchases(page: number, status: string, eventId: string) {
    return data(
      this.raffles.adminPurchasesGet(
        page,
        20,
        eventId || undefined,
        (status || undefined) as RaffleArgs<'adminPurchasesGet'>[3],
        'body',
        false,
        options(),
      ),
    );
  }

  purchase(id: string) {
    return data(this.raffles.adminPurchasesIdGet(id, 'body', false, options()));
  }

  attempt(purchaseId: string, attemptId: string) {
    return data(
      this.raffles.adminPurchasesIdAttemptsAttemptIdGet(
        purchaseId,
        attemptId,
        'body',
        false,
        options(),
      ),
    );
  }

  /** Private file: read with the admin token, kept only as a blob in this tab. */
  receipt(purchaseId: string, attemptId: string): Observable<Blob> {
    const path = `/admin/purchases/${encodeURIComponent(purchaseId)}/attempts/${encodeURIComponent(attemptId)}/receipt`;
    return this.http.get(this.base + path, {
      context: new HttpContext(),
      responseType: 'blob',
      transferCache: false,
    });
  }

  review(purchaseId: string, attemptId: string, version: number): Observable<unknown> {
    return this.raffles.adminPurchasesIdAttemptsAttemptIdReviewPost(
      purchaseId,
      attemptId,
      O,
      C,
      { version },
      'body',
      false,
      options(),
    );
  }

  reject(
    purchaseId: string,
    attemptId: string,
    version: number,
    reason: RejectReason,
  ): Observable<unknown> {
    return this.raffles.adminPurchasesIdAttemptsAttemptIdRejectPost(
      purchaseId,
      attemptId,
      O,
      C,
      { version, reason },
      'body',
      false,
      options(),
    );
  }

  decide(approve: boolean, decision: Decision): Observable<DecisionResult> {
    const call = approve
      ? this.api.adminPaymentsApprovePost(O, C, decision, 'body', false, options())
      : this.api.adminPaymentsReconcilePost(O, C, decision, 'body', false, options());
    return data(call).pipe(
      map((result) => {
        if (!result.classification) throw new ApiError('server');
        return {
          classification: result.classification as Classification,
          approvalId: result.approvalId ?? null,
        };
      }),
    );
  }

  movements(page: number, status: MovementStatus | '') {
    return data(
      this.api.adminPaymentMovementsGet(page, 20, status || undefined, 'body', false, options()),
    );
  }

  movement(id: string) {
    return data(this.api.adminPaymentMovementsIdGet(id, 'body', false, options()));
  }

  recordMovement(body: object): Observable<unknown> {
    const movement = body as Args<'adminPaymentMovementsPost'>[2];
    return this.api.adminPaymentMovementsPost(O, C, movement, 'body', false, options());
  }

  /** Only a manual, unused entry. The server keeps the row and records who voided it and why. */
  voidMovement(id: string, version: number, reason: VoidReason, note: string): Observable<unknown> {
    return this.api.adminPaymentMovementsIdVoidPost(
      id,
      O,
      C,
      { version, reason, note },
      'body',
      false,
      options(),
    );
  }

  cases(page: number, status: CaseStatus | '') {
    return data(
      this.api.adminPaymentCasesGet(
        page,
        20,
        status || undefined,
        undefined,
        undefined,
        'body',
        false,
        options(),
      ),
    );
  }

  resolveCase(id: string, version: number, action: CaseAction): Observable<unknown> {
    return this.api.adminPaymentCasesIdResolvePost(
      id,
      O,
      C,
      { version, action },
      'body',
      false,
      options(),
    );
  }

  providers(): Observable<Provider[]> {
    return items(this.api.adminPaymentProvidersGet('body', false, options())).pipe(
      map((list) =>
        list.map((row) => ({
          code: text(row['code']),
          status: text(row['status']),
          reason: text(row['reason']) || null,
        })),
      ),
    );
  }

  reconciliations(page: number, status: string): Observable<Reconciliation[]> {
    return items(
      this.api.adminReconciliationResultsGet(
        page,
        20,
        undefined,
        undefined,
        undefined,
        (status || undefined) as Args<'adminReconciliationResultsGet'>[5],
        'body',
        false,
        options(),
      ),
    ).pipe(
      map((list) =>
        list.map((row) => ({
          id: text(row['id']),
          outcome: text(row['outcome']),
          explanation: text(row['explanation']),
          updatedAt: text(row['updatedAt']),
          amount: text(row['amount']),
          currency: text(row['currency']),
          provider: text(row['provider']) || null,
          purchaseId: text(row['purchaseId']) || null,
        })),
      ),
    );
  }

  extractions(page: number, status: string): Observable<Extraction[]> {
    return items(
      this.api.adminEvidenceExtractionsGet(
        page,
        20,
        undefined,
        undefined,
        (status || undefined) as Args<'adminEvidenceExtractionsGet'>[4],
        'body',
        false,
        options(),
      ),
    ).pipe(
      map((list) =>
        list.map((row) => ({
          id: text(row['id']),
          status: text(row['status']),
          engine: text(row['engine']),
          fields: extracted(row['fields']),
          duplicateEvidence: row['duplicateEvidence'] === true,
          similarEvidence: row['similarEvidence'] === true,
          updatedAt: text(row['updatedAt']),
          purchaseId: text(row['purchaseId']) || null,
        })),
      ),
    );
  }

  summary(eventId: string) {
    return data(this.raffles.adminRafflesIdFinancialSummaryGet(eventId, 'body', false, options()));
  }

  methods(page: number) {
    return data(
      this.api.adminPaymentMethodsGet(page, 50, undefined, undefined, 'body', false, options()),
    );
  }

  createMethod(body: object): Observable<unknown> {
    const method = body as Args<'adminPaymentMethodsPost'>[2];
    return this.api.adminPaymentMethodsPost(O, C, method, 'body', false, options());
  }

  updateMethod(id: string, body: object): Observable<unknown> {
    const method = body as Args<'adminPaymentMethodsIdPatch'>[3];
    return this.api.adminPaymentMethodsIdPatch(id, O, C, method, 'body', false, options());
  }

  toggleMethod(id: string, version: number, enable: boolean): Observable<unknown> {
    const args = [id, O, C, { version }, 'body', false, options()] as const;
    return enable
      ? this.api.adminPaymentMethodsIdEnablePost(...args)
      : this.api.adminPaymentMethodsIdDisablePost(...args);
  }

  raffleMethods(eventId: string) {
    return data(this.raffles.adminRafflesIdPaymentMethodsGet(eventId, 'body', false, options()));
  }

  saveRaffleMethods(eventId: string, body: object): Observable<unknown> {
    const config = body as RaffleArgs<'adminRafflesIdPaymentMethodsPut'>[3];
    return this.raffles.adminRafflesIdPaymentMethodsPut(
      eventId,
      O,
      C,
      config,
      'body',
      false,
      options(),
    );
  }
}
