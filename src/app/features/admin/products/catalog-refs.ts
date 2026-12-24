import { inject, Injector } from '@angular/core';
import { AdminCatalogApi } from '@api/admin/admin-catalog.api';
import { AdminContentApi } from '@api/admin/admin-content.api';
import { AdminRecord } from '@api/admin/admin.models';
import { text } from '../shared/common-fields';
import { RefSource } from '../shared/form/fields';
import { lazySource, refSource } from '../shared/refs';

/**
 * Field definitions are module constants, so the services behind the relation selects are
 * resolved through the injector that the route hands over.
 */
let injector: Injector;
export function useInjector(value: Injector): void {
  injector = value;
}

const source = (factory: () => () => RefSource) =>
  lazySource(
    () => injector,
    () => factory()(),
  );

const named = (record: AdminRecord) => text(record['name']);

const brandsOf = (kind: 'PRODUCT' | 'MOTORCYCLE') => () =>
  refSource(() => inject(AdminCatalogApi).brands, named, {
    only: (brand) => brand['classification'] === kind || brand['classification'] === 'BOTH',
  });

export const productBrands = source(brandsOf('PRODUCT'));
export const motorcycleBrands = source(brandsOf('MOTORCYCLE'));
export const categories = source(() => refSource(() => inject(AdminCatalogApi).categories, named));
export const products = source(() =>
  refSource(() => inject(AdminCatalogApi).products, named, { search: true }),
);
export const motorcycles = source(() =>
  refSource(
    () => inject(AdminCatalogApi).motorcycles,
    (r) => text(r['title']),
    { search: true },
  ),
);
export const models = source(() =>
  refSource(
    () => inject(AdminCatalogApi).models,
    (r) =>
      [r['name'], r['generation'], r['variant'], `${r['yearFrom']}–${r['yearTo']}`]
        .filter(Boolean)
        .join(' · '),
  ),
);
export const banners = source(() =>
  refSource(
    () => inject(AdminContentApi).banners,
    (r) => text((r['content'] as Record<string, unknown> | undefined)?.['title']),
    { search: true },
  ),
);

export const inContext = <T>(run: (injector: Injector) => T) => run(injector);
