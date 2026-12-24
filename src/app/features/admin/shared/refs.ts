import { Injector, runInInjectionContext } from '@angular/core';
import { map } from 'rxjs';
import { AdminEndpoint, AdminRecord } from '@api/admin/admin.models';
import { RefSource } from './form/fields';

const PAGE_SIZE = 50;

/** Turns a list endpoint into the choices of a relation field. */
export function refSource(
  endpoint: () => AdminEndpoint,
  label: (record: AdminRecord) => string,
  extra: { search?: boolean; only?: (record: AdminRecord) => boolean } = {},
): () => RefSource {
  return () => {
    const api = endpoint();
    const option = (record: AdminRecord) => ({ value: record.id, label: label(record) });
    return {
      search: extra.search,
      page: (page, text) =>
        api.list({ page, pageSize: PAGE_SIZE, filters: text ? { q: text } : {} }).pipe(
          map(({ items }) => ({
            options: items
              .filter((item) => !item.archivedAt && (extra.only?.(item) ?? true))
              .map(option),
            more: items.length === PAGE_SIZE,
          })),
        ),
      byId: (id) => api.get(id).pipe(map(option)),
    };
  };
}

/**
 * Field definitions are static, but their data comes from injectable services: this defers the
 * lookup until a request is made, inside the injector captured by the route.
 */
export function lazySource(injector: () => Injector, factory: () => RefSource): RefSource {
  let source: RefSource | null = null;
  const resolve = () => (source ??= runInInjectionContext(injector(), factory));
  return {
    page: (page, text) => resolve().page(page, text),
    byId: (id) => resolve().byId(id),
  };
}
