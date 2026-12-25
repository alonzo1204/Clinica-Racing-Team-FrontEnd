import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { ApiError } from '@core/http/api-error';
import { BROWSER_ORIGIN as O, CSRF_VALUE as C } from '../api-response';
import { DefaultService } from '../generated/admin-operations/api/default.service';
import { options } from './admin-request';

type Args<M extends keyof DefaultService> = DefaultService[M] extends (...args: infer A) => unknown
  ? A
  : never;

export type JobStatus =
  'PENDING' | 'RUNNING' | 'RETRY' | 'COMPLETED' | 'FAILED' | 'CANCELLED' | 'UNCERTAIN';
export type DeliveryStatus =
  'PENDING' | 'SENDING' | 'SENT' | 'TEMPORARY' | 'PERMANENT' | 'DISABLED' | 'UNCERTAIN';

/** The automation reads have no schema in the contract: every field is checked here. */
export interface Automation {
  code: string;
  description: string;
  enabled: boolean;
  /** Money or ticket processes: the panel never runs nor repeats them. */
  sensitive: boolean;
  paused: boolean;
  frequencySeconds: number;
  nextRunAt: string;
  version: number;
}

export interface Job {
  id: string;
  code: string;
  origin: string;
  status: string;
  attempts: number;
  maxAttempts: number;
  createdAt: string;
  finishedAt: string;
  lastError: string;
  version: number;
}

export interface Run {
  ordinal: number;
  startedAt: string;
  finishedAt: string;
  outcome: string;
}

type Dto = Record<string, unknown>;
const object = (value: unknown): Dto => (value && typeof value === 'object' ? (value as Dto) : {});
const text = (value: unknown) => (typeof value === 'string' ? value : '');
const count = (value: unknown) => (typeof value === 'number' ? value : 0);

const list = (value: unknown): Dto[] => {
  if (!Array.isArray(value)) throw new ApiError('server');
  return value.map(object);
};

export function toAutomation(dto: Dto): Automation {
  return {
    code: text(dto['code']),
    description: text(dto['description']),
    enabled: dto['enabled'] === true,
    // Anything not explicitly harmless is treated as sensitive.
    sensitive: dto['sensitive'] !== false,
    paused: !!dto['pausedAt'],
    frequencySeconds: count(dto['frequencySeconds']),
    nextRunAt: text(dto['nextRunAt']),
    version: count(dto['version']),
  };
}

/** Payloads are never read: only what an operator needs. */
export function toJob(value: unknown): Job {
  const dto = object(value);
  return {
    id: text(dto['id']),
    code: text(dto['code']),
    origin: text(dto['origin']),
    status: text(dto['status']),
    attempts: count(dto['attempts']),
    maxAttempts: count(dto['maxAttempts']),
    createdAt: text(dto['createdAt']),
    finishedAt: text(dto['finishedAt']),
    lastError: text(dto['lastError']),
    version: count(dto['version']),
  };
}

const data = <T>(source: Observable<{ data?: T }>): Observable<T> =>
  source.pipe(
    map((response) => {
      if (!response.data) throw new ApiError('server');
      return response.data;
    }),
  );

/** Processes run in the backend: the browser schedules nothing and sends no messages. */
@Injectable({ providedIn: 'root' })
export class AdminOperationsApi {
  private readonly api = inject(DefaultService);

  automations(): Observable<Automation[]> {
    return data(this.api.adminAutomationGet('body', false, options())).pipe(
      map((result) => list(object(result)['items']).map(toAutomation)),
    );
  }

  pause(code: string, version: number, reason: string, resume: boolean): Observable<unknown> {
    const args = [code, O, C, { version, reason }, 'body', false, options()] as const;
    return resume
      ? this.api.adminAutomationCodeResumePost(...args)
      : this.api.adminAutomationCodePausePost(...args);
  }

  run(code: string, version: number, reason: string): Observable<unknown> {
    const body = { version, reason } as Args<'adminAutomationCodeRunPost'>[3];
    return this.api.adminAutomationCodeRunPost(code, O, C, body, 'body', false, options());
  }

  jobs(page: number, status: JobStatus | '', code: string): Observable<Job[]> {
    return data(
      this.api.adminAutomationJobsGet(
        page,
        20,
        code || undefined,
        status || undefined,
        undefined,
        'body',
        false,
        options(),
      ),
    ).pipe(map((result) => list(object(result)['items']).map(toJob)));
  }

  runs(jobId: string): Observable<Run[]> {
    return data(this.api.adminAutomationJobsIdGet(jobId, 'body', false, options())).pipe(
      map((result) =>
        list(object(result)['history']).map((dto) => ({
          ordinal: count(dto['ordinal']),
          startedAt: text(dto['startedAt']),
          finishedAt: text(dto['finishedAt']),
          outcome: text(dto['outcome']),
        })),
      ),
    );
  }

  jobCommand(
    id: string,
    action: 'retry' | 'cancel',
    version: number,
    reason: string,
  ): Observable<unknown> {
    const args = [id, O, C, { version, reason }, 'body', false, options()] as const;
    return action === 'retry'
      ? this.api.adminAutomationJobsIdRetryPost(...args)
      : this.api.adminAutomationJobsIdCancelPost(...args);
  }

  incidents(page: number) {
    return data(
      this.api.adminAutomationIncidentsGet(
        page,
        20,
        undefined,
        undefined,
        undefined,
        'body',
        false,
        options(),
      ),
    );
  }

  incident(
    id: string,
    action: 'acknowledge' | 'resolve',
    version: number,
    reason: string,
  ): Observable<unknown> {
    const args = [id, O, C, { version, reason }, 'body', false, options()] as const;
    return action === 'acknowledge'
      ? this.api.adminOperationsIncidentsIdAcknowledgePost(...args)
      : this.api.adminOperationsIncidentsIdResolvePost(...args);
  }

  overview() {
    return data(this.api.adminOperationsOverviewGet('body', false, options()));
  }

  alerts(page: number) {
    return data(
      this.api.adminOperationsAlertsGet(page, 20, undefined, undefined, 'body', false, options()),
    );
  }

  deliveries(page: number, status: DeliveryStatus | '', channel: 'EMAIL' | 'SMS' | '') {
    return data(
      this.api.adminDeliveriesGet(
        page,
        20,
        status || undefined,
        channel || undefined,
        undefined,
        'body',
        false,
        options(),
      ),
    );
  }

  deliverySummary(channel: 'EMAIL' | 'SMS' | '') {
    return data(
      this.api.adminDeliveriesSummaryGet(
        undefined,
        channel || undefined,
        undefined,
        'body',
        false,
        options(),
      ),
    );
  }

  retryDelivery(id: string, version: number): Observable<unknown> {
    return this.api.adminDeliveriesIdRetryPost(id, O, C, { version }, 'body', false, options());
  }

  analytics(days: number) {
    return data(this.api.adminAnalyticsGet(1, 20, days, 'body', false, options()));
  }

  searchDemand(days: number) {
    return data(this.api.adminAnalyticsSearchDemandGet(1, 20, days, 'body', false, options()));
  }
}
