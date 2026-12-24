import { isPlatformServer } from '@angular/common';
import { HttpContext } from '@angular/common/http';
import { inject, Injectable, PLATFORM_ID } from '@angular/core';
import { catchError, map, Observable, of, throwError } from 'rxjs';
import { API_BASE_URL } from '@core/config/api-base-url';
import { MAX_RETRIES, TIMEOUT_MS } from '@core/http/api-context';
import { toApiError } from '@core/http/api-error';
import {
  mapAll,
  toBanner,
  toBusinessInfo,
  toOffer,
  toProject,
  toPromotion,
  toSection,
  toService,
} from './content.mappers';
import {
  Banner,
  BusinessInfo,
  HomeContent,
  Project,
  PromotionPage,
  Section,
  Service,
} from './content.models';
import { DefaultService } from './generated/content/api/default.service';

export type SectionKey =
  'HOME_INTRO' | 'ABOUT_US' | 'WHY_CHOOSE_US' | 'WORKSHOP_INTRO' | 'CONTACT_INTRO' | 'FAQ';

const PAGE_SIZE = 100;

/** Unpublished content answers 404; that is an empty result, not a failure. */
const optional = <T>(source: Observable<T>) =>
  source.pipe(
    catchError((error: unknown) =>
      toApiError(error).kind === 'not-found' ? of(null) : throwError(() => error),
    ),
  );

/** Anonymous, read only content published from the backend CMS. */
@Injectable({ providedIn: 'root' })
export class ContentApi {
  private readonly api = inject(DefaultService);
  private readonly base = inject(API_BASE_URL);
  private readonly server = isPlatformServer(inject(PLATFORM_ID));

  home(): Observable<HomeContent> {
    return this.api.publicHomeGet('body', false, this.options()).pipe(
      map(({ data }) => ({
        info: toBusinessInfo(data.settings),
        banners: mapAll(data.banners, (dto) => toBanner(this.base, dto)),
        services: mapAll(data.services, (dto) => toService(this.base, dto)),
        projects: mapAll(data.gallery, (dto) => toProject(this.base, dto)),
        sections: mapAll(data.sections, (dto) => toSection(this.base, dto)),
        offers: mapAll(data.featured, (dto) => toOffer(this.base, dto)),
      })),
    );
  }

  info(): Observable<BusinessInfo> {
    return this.api
      .publicSettingsGet('body', false, this.options())
      .pipe(map(({ data }) => toBusinessInfo(data)));
  }

  services() {
    return this.api
      .publicServicesGet(
        1,
        PAGE_SIZE,
        undefined,
        undefined,
        undefined,
        'body',
        false,
        this.options(),
      )
      .pipe(map(({ data }) => mapAll(data.items, (dto) => toService(this.base, dto))));
  }

  service(slug: string): Observable<Service | null> {
    return optional(
      this.api
        .publicServicesSlugGet(slug, 'body', false, this.options())
        .pipe(map(({ data }) => toService(this.base, data))),
    );
  }

  projects() {
    return this.api
      .publicGalleryGet(
        1,
        PAGE_SIZE,
        undefined,
        undefined,
        undefined,
        'body',
        false,
        this.options(),
      )
      .pipe(map(({ data }) => mapAll(data.items, (dto) => toProject(this.base, dto))));
  }

  project(slug: string): Observable<Project | null> {
    return optional(
      this.api
        .publicGallerySlugGet(slug, 'body', false, this.options())
        .pipe(map(({ data }) => toProject(this.base, data))),
    );
  }

  section(key: SectionKey): Observable<Section | null> {
    return optional(
      this.api
        .publicCmsKeyGet(key, 'body', false, this.options())
        .pipe(map(({ data }) => toSection(this.base, data))),
    );
  }

  /** First published banner of a page, if there is one. */
  banner(placement: 'MOTORCYCLES' | 'PRODUCTS'): Observable<Banner | null> {
    return this.api
      .publicBannersGet(1, 1, undefined, undefined, placement, 'body', false, this.options())
      .pipe(map(({ data }) => mapAll(data.items, (dto) => toBanner(this.base, dto))[0] ?? null));
  }

  /** Campaigns the backend is applying right now. */
  promotions(page = 1, pageSize = 6): Observable<PromotionPage> {
    return this.api.publicPromotionsGet(page, pageSize, 'body', false, this.options()).pipe(
      map(({ data }) => ({
        items: mapAll(data.items, toPromotion),
        hasNext: data.items.length === pageSize,
      })),
    );
  }

  /** A slow backend must not hold the server rendered response. */
  private options() {
    const context = new HttpContext();
    if (this.server) context.set(TIMEOUT_MS, 4000).set(MAX_RETRIES, 0);
    return { context };
  }
}
