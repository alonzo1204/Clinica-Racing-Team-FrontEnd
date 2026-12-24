import { map, Observable } from 'rxjs';
import { authMode } from '@core/http/api-context';
import { ApiError } from '@core/http/api-error';
import { AdminPage, AdminRecord } from './admin.models';

/** Private responses: always with the admin token and never kept in the transfer cache. */
export const options = () => ({ context: authMode('auto'), transferCache: false });

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

const toRecord = (value: unknown): AdminRecord => {
  if (!isObject(value) || typeof value['id'] !== 'string') throw new ApiError('server');
  return value as AdminRecord;
};

export const record = (source: Observable<{ data?: unknown }>) =>
  source.pipe(map((response) => toRecord(response.data)));

export const page = (source: Observable<{ data?: unknown }>) =>
  source.pipe(
    map(({ data }): AdminPage => {
      if (!isObject(data) || !Array.isArray(data['items'])) throw new ApiError('server');
      return {
        page: Number(data['page']),
        pageSize: Number(data['pageSize']),
        items: data['items'].map(toRecord),
      };
    }),
  );
