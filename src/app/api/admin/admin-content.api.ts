import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { ApiError } from '@core/http/api-error';
import { BROWSER_ORIGIN as O, CSRF_VALUE as C } from '../api-response';
import { DefaultService } from '../generated/admin-content/api/default.service';
import { AdminEndpoint, AdminQuery, AdminRecord } from './admin.models';
import { options, page, record } from './admin-request';

type Status = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
type Placement =
  'HOME_HERO' | 'HOME_SECONDARY' | 'SERVICES' | 'PRODUCTS' | 'MOTORCYCLES' | 'RAFFLES';

/** The four workshop resources share their filter parameters. */
const filters = ({ page, pageSize, filters: f = {} }: AdminQuery) =>
  [
    page,
    pageSize,
    f['q'] || undefined,
    (f['featured'] || undefined) as 'true' | 'false' | undefined,
    (f['placement'] || undefined) as Placement | undefined,
    (f['status'] || undefined) as Status | undefined,
  ] as const;

// Bodies are built by the typed forms from the contract's fields; the server validates them.
type Body<M extends keyof DefaultService, I extends number> = DefaultService[M] extends (
  ...args: infer A
) => unknown
  ? A[I]
  : never;

@Injectable({ providedIn: 'root' })
export class AdminContentApi {
  private readonly api = inject(DefaultService);

  readonly cms: AdminEndpoint = {
    list: (q) => page(this.api.adminCmsGet(...filters(q), 'body', false, options())),
    get: (id) => record(this.api.adminCmsIdGet(id, 'body', false, options())),
    create: (body) =>
      record(
        this.api.adminCmsPost(O, C, body as Body<'adminCmsPost', 2>, 'body', false, options()),
      ),
    update: (id, body) =>
      record(
        this.api.adminCmsIdPatch(
          id,
          O,
          C,
          body as Body<'adminCmsIdPatch', 3>,
          'body',
          false,
          options(),
        ),
      ),
    archive: (id, version) =>
      record(this.api.adminCmsIdDelete(id, O, C, { version }, 'body', false, options())),
    publish: (id, version) =>
      record(this.api.adminCmsIdPublishPost(id, O, C, { version }, 'body', false, options())),
    unpublish: (id, version) =>
      record(this.api.adminCmsIdUnpublishPost(id, O, C, { version }, 'body', false, options())),
  };

  readonly banners: AdminEndpoint = {
    list: (q) => page(this.api.adminBannersGet(...filters(q), 'body', false, options())),
    get: (id) => record(this.api.adminBannersIdGet(id, 'body', false, options())),
    create: (body) =>
      record(
        this.api.adminBannersPost(
          O,
          C,
          body as Body<'adminBannersPost', 2>,
          'body',
          false,
          options(),
        ),
      ),
    update: (id, body) =>
      record(
        this.api.adminBannersIdPatch(
          id,
          O,
          C,
          body as Body<'adminBannersIdPatch', 3>,
          'body',
          false,
          options(),
        ),
      ),
    archive: (id, version) =>
      record(this.api.adminBannersIdDelete(id, O, C, { version }, 'body', false, options())),
    publish: (id, version) =>
      record(this.api.adminBannersIdPublishPost(id, O, C, { version }, 'body', false, options())),
    unpublish: (id, version) =>
      record(this.api.adminBannersIdUnpublishPost(id, O, C, { version }, 'body', false, options())),
  };

  readonly services: AdminEndpoint = {
    list: (q) => page(this.api.adminServicesGet(...filters(q), 'body', false, options())),
    get: (id) => record(this.api.adminServicesIdGet(id, 'body', false, options())),
    create: (body) =>
      record(
        this.api.adminServicesPost(
          O,
          C,
          body as Body<'adminServicesPost', 2>,
          'body',
          false,
          options(),
        ),
      ),
    update: (id, body) =>
      record(
        this.api.adminServicesIdPatch(
          id,
          O,
          C,
          body as Body<'adminServicesIdPatch', 3>,
          'body',
          false,
          options(),
        ),
      ),
    archive: (id, version) =>
      record(this.api.adminServicesIdDelete(id, O, C, { version }, 'body', false, options())),
    publish: (id, version) =>
      record(this.api.adminServicesIdPublishPost(id, O, C, { version }, 'body', false, options())),
    unpublish: (id, version) =>
      record(
        this.api.adminServicesIdUnpublishPost(id, O, C, { version }, 'body', false, options()),
      ),
  };

  readonly gallery: AdminEndpoint = {
    list: (q) => page(this.api.adminGalleryGet(...filters(q), 'body', false, options())),
    get: (id) => record(this.api.adminGalleryIdGet(id, 'body', false, options())),
    create: (body) =>
      record(
        this.api.adminGalleryPost(
          O,
          C,
          body as Body<'adminGalleryPost', 2>,
          'body',
          false,
          options(),
        ),
      ),
    update: (id, body) =>
      record(
        this.api.adminGalleryIdPatch(
          id,
          O,
          C,
          body as Body<'adminGalleryIdPatch', 3>,
          'body',
          false,
          options(),
        ),
      ),
    archive: (id, version) =>
      record(this.api.adminGalleryIdDelete(id, O, C, { version }, 'body', false, options())),
    publish: (id, version) =>
      record(this.api.adminGalleryIdPublishPost(id, O, C, { version }, 'body', false, options())),
    unpublish: (id, version) =>
      record(this.api.adminGalleryIdUnpublishPost(id, O, C, { version }, 'body', false, options())),
  };

  /** Single record of the business; it can only be read and patched. */
  settings(): Observable<AdminRecord> {
    return this.api.adminSettingsGet('body', false, options()).pipe(map(toSettings));
  }

  updateSettings(body: object): Observable<AdminRecord> {
    return this.api
      .adminSettingsPatch(O, C, body as Body<'adminSettingsPatch', 2>, 'body', false, options())
      .pipe(map(toSettings));
  }
}

function toSettings(response: { data?: unknown }): AdminRecord {
  const data = response.data as AdminRecord | undefined;
  if (!data || typeof data.version !== 'number') throw new ApiError('server');
  return data;
}
