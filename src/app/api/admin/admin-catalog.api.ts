import { inject, Injectable } from '@angular/core';
import { BROWSER_ORIGIN as O, CSRF_VALUE as C } from '../api-response';
import { DefaultService } from '../generated/admin-catalog/api/default.service';
import { AdminEndpoint, AdminQuery } from './admin.models';
import { options, page, record } from './admin-request';

type Args<M extends keyof DefaultService> = DefaultService[M] extends (...args: infer A) => unknown
  ? A
  : never;

const value = <T extends string>(query: AdminQuery, key: string) =>
  (query.filters?.[key] || undefined) as T | undefined;

@Injectable({ providedIn: 'root' })
export class AdminCatalogApi {
  private readonly api = inject(DefaultService);

  readonly products: AdminEndpoint = {
    list: (q) =>
      page(
        this.api.adminProductsGet(
          q.page,
          q.pageSize,
          value(q, 'brandId'),
          value(q, 'categoryId'),
          value(q, 'q'),
          value(q, 'availability'),
          value(q, 'featured'),
          undefined,
          undefined,
          undefined,
          value(q, 'sort'),
          undefined,
          undefined,
          value(q, 'status'),
          'body',
          false,
          options(),
        ),
      ),
    get: (id) => record(this.api.adminProductsIdGet(id, 'body', false, options())),
    create: (body) =>
      record(
        this.api.adminProductsPost(
          O,
          C,
          body as Args<'adminProductsPost'>[2],
          'body',
          false,
          options(),
        ),
      ),
    update: (id, body) =>
      record(
        this.api.adminProductsIdPatch(
          id,
          O,
          C,
          body as Args<'adminProductsIdPatch'>[3],
          'body',
          false,
          options(),
        ),
      ),
    archive: (id, version) =>
      record(this.api.adminProductsIdDelete(id, O, C, { version }, 'body', false, options())),
    publish: (id, version) =>
      record(this.api.adminProductsIdPublishPost(id, O, C, { version }, 'body', false, options())),
    unpublish: (id, version) =>
      record(
        this.api.adminProductsIdUnpublishPost(id, O, C, { version }, 'body', false, options()),
      ),
  };

  readonly brands: AdminEndpoint = {
    list: (q) =>
      page(this.api.adminProductsBrandsGet(q.page, q.pageSize, 'body', false, options())),
    get: (id) => record(this.api.adminProductsBrandsIdGet(id, 'body', false, options())),
    create: (body) =>
      record(
        this.api.adminProductsBrandsPost(
          O,
          C,
          body as Args<'adminProductsBrandsPost'>[2],
          'body',
          false,
          options(),
        ),
      ),
    update: (id, body) =>
      record(
        this.api.adminProductsBrandsIdPatch(
          id,
          O,
          C,
          body as Args<'adminProductsBrandsIdPatch'>[3],
          'body',
          false,
          options(),
        ),
      ),
    archive: (id, version) =>
      record(this.api.adminProductsBrandsIdDelete(id, O, C, { version }, 'body', false, options())),
  };

  readonly categories: AdminEndpoint = {
    list: (q) =>
      page(this.api.adminProductsCategoriesGet(q.page, q.pageSize, 'body', false, options())),
    get: (id) => record(this.api.adminProductsCategoriesIdGet(id, 'body', false, options())),
    create: (body) =>
      record(
        this.api.adminProductsCategoriesPost(
          O,
          C,
          body as Args<'adminProductsCategoriesPost'>[2],
          'body',
          false,
          options(),
        ),
      ),
    update: (id, body) =>
      record(
        this.api.adminProductsCategoriesIdPatch(
          id,
          O,
          C,
          body as Args<'adminProductsCategoriesIdPatch'>[3],
          'body',
          false,
          options(),
        ),
      ),
    archive: (id, version) =>
      record(
        this.api.adminProductsCategoriesIdDelete(id, O, C, { version }, 'body', false, options()),
      ),
  };

  readonly attributes: AdminEndpoint = {
    list: (q) =>
      page(
        this.api.adminProductsAttributesGet(
          q.page,
          q.pageSize,
          value(q, 'categoryId'),
          'body',
          false,
          options(),
        ),
      ),
    get: (id) => record(this.api.adminProductsAttributesIdGet(id, 'body', false, options())),
    create: (body) =>
      record(
        this.api.adminProductsAttributesPost(
          O,
          C,
          body as Args<'adminProductsAttributesPost'>[2],
          'body',
          false,
          options(),
        ),
      ),
    update: (id, body) =>
      record(
        this.api.adminProductsAttributesIdPatch(
          id,
          O,
          C,
          body as Args<'adminProductsAttributesIdPatch'>[3],
          'body',
          false,
          options(),
        ),
      ),
    archive: (id, version) =>
      record(
        this.api.adminProductsAttributesIdDelete(id, O, C, { version }, 'body', false, options()),
      ),
  };

  readonly models: AdminEndpoint = {
    list: (q) =>
      page(
        this.api.adminMotorcyclesModelsGet(
          q.page,
          q.pageSize,
          value(q, 'brandId'),
          value(q, 'segment'),
          'body',
          false,
          options(),
        ),
      ),
    get: (id) => record(this.api.adminMotorcyclesModelsIdGet(id, 'body', false, options())),
    create: (body) =>
      record(
        this.api.adminMotorcyclesModelsPost(
          O,
          C,
          body as Args<'adminMotorcyclesModelsPost'>[2],
          'body',
          false,
          options(),
        ),
      ),
    update: (id, body) =>
      record(
        this.api.adminMotorcyclesModelsIdPatch(
          id,
          O,
          C,
          body as Args<'adminMotorcyclesModelsIdPatch'>[3],
          'body',
          false,
          options(),
        ),
      ),
    archive: (id, version) =>
      record(
        this.api.adminMotorcyclesModelsIdDelete(id, O, C, { version }, 'body', false, options()),
      ),
  };

  readonly motorcycles: AdminEndpoint = {
    list: (q) =>
      page(
        this.api.adminMotorcyclesGet(
          q.page,
          q.pageSize,
          value(q, 'brandId'),
          value(q, 'segment'),
          value(q, 'modelId'),
          value(q, 'condition'),
          value(q, 'availability'),
          value(q, 'featured'),
          value(q, 'q'),
          undefined,
          undefined,
          undefined,
          undefined,
          undefined,
          undefined,
          undefined,
          undefined,
          undefined,
          value(q, 'sort'),
          value(q, 'status'),
          'body',
          false,
          options(),
        ),
      ),
    get: (id) => record(this.api.adminMotorcyclesIdGet(id, 'body', false, options())),
    create: (body) =>
      record(
        this.api.adminMotorcyclesPost(
          O,
          C,
          body as Args<'adminMotorcyclesPost'>[2],
          'body',
          false,
          options(),
        ),
      ),
    update: (id, body) =>
      record(
        this.api.adminMotorcyclesIdPatch(
          id,
          O,
          C,
          body as Args<'adminMotorcyclesIdPatch'>[3],
          'body',
          false,
          options(),
        ),
      ),
    archive: (id, version) =>
      record(this.api.adminMotorcyclesIdDelete(id, O, C, { version }, 'body', false, options())),
    publish: (id, version) =>
      record(
        this.api.adminMotorcyclesIdPublishPost(id, O, C, { version }, 'body', false, options()),
      ),
    unpublish: (id, version) =>
      record(
        this.api.adminMotorcyclesIdUnpublishPost(id, O, C, { version }, 'body', false, options()),
      ),
  };

  readonly promotions: AdminEndpoint = {
    list: (q) => page(this.api.adminPromotionsGet(q.page, q.pageSize, 'body', false, options())),
    get: (id) => record(this.api.adminPromotionsIdGet(id, 'body', false, options())),
    create: (body) =>
      record(
        this.api.adminPromotionsPost(
          O,
          C,
          body as Args<'adminPromotionsPost'>[2],
          'body',
          false,
          options(),
        ),
      ),
    update: (id, body) =>
      record(
        this.api.adminPromotionsIdPatch(
          id,
          O,
          C,
          body as Args<'adminPromotionsIdPatch'>[3],
          'body',
          false,
          options(),
        ),
      ),
    archive: (id, version) =>
      record(this.api.adminPromotionsIdDelete(id, O, C, { version }, 'body', false, options())),
    publish: (id, version) =>
      record(
        this.api.adminPromotionsIdPublishPost(id, O, C, { version }, 'body', false, options()),
      ),
    unpublish: (id, version) =>
      record(
        this.api.adminPromotionsIdUnpublishPost(id, O, C, { version }, 'body', false, options()),
      ),
  };
}
