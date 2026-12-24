import { Component, computed, inject, input, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { RaffleApi } from '@api/raffle.api';
import { RAFFLE_STATES } from '@api/raffle.models';
import { SITE_ORIGIN } from '@core/config/site-origin';
import { BusinessInfoStore } from '@core/content/business-info';
import { CrtBadge } from '@shared/ui/badge';
import { CrtLightbox } from '@shared/ui/lightbox';
import { CrtLoadState } from '@shared/ui/load-state';
import { CrtMedia } from '@shared/ui/media';
import { CrtSectionHeading } from '@shared/ui/section-heading';
import { dateTime } from '@shared/util/format';
import { whatsappUrl } from '@shared/util/links';
import { NotFound } from '../not-found/not-found';
import { usePageSeo, usePageStatus } from '../page';
import { RaffleTiming } from '../parts/raffle-timing';
import { breadcrumbs } from './breadcrumbs';

@Component({
  selector: 'app-raffle-detail',
  imports: [
    RouterLink,
    CrtBadge,
    CrtLightbox,
    CrtLoadState,
    CrtMedia,
    CrtSectionHeading,
    NotFound,
    RaffleTiming,
  ],
  templateUrl: './raffle-detail.html',
  styleUrl: './raffle-detail.scss',
})
export class RaffleDetail {
  readonly slug = input.required<string>();

  private readonly api = inject(RaffleApi);
  private readonly business = inject(BusinessInfoStore);
  private readonly siteOrigin = inject(SITE_ORIGIN);
  private readonly checked = new Set<string>();
  protected readonly viewing = signal<number | null>(null);

  protected readonly resource = rxResource({
    params: () => this.slug(),
    stream: ({ params }) => this.api.detail(params),
  });
  protected readonly raffle = computed(() =>
    this.resource.hasValue() ? this.resource.value() : null,
  );
  protected readonly missing = computed(
    () => this.resource.hasValue() && this.resource.value() === null,
  );

  private readonly found = computed(() => (this.raffle() ? this.slug() : undefined));
  protected readonly prizes = rxResource({
    params: () => this.found(),
    stream: ({ params }) => this.api.prizes(params),
  });
  protected readonly terms = rxResource({
    params: () => this.found(),
    stream: ({ params }) => this.api.terms(params),
  });
  /** Never asked for before the raffle is finished, so nothing can show early. */
  protected readonly results = rxResource({
    params: () => (this.raffle()?.state === 'COMPLETED' ? this.slug() : undefined),
    stream: ({ params }) => this.api.results(params),
  });

  protected readonly prizeList = computed(() =>
    this.prizes.hasValue() ? this.prizes.value() : [],
  );
  protected readonly legal = computed(() => (this.terms.hasValue() ? this.terms.value() : null));
  protected readonly winners = computed(() => {
    if (!this.results.hasValue()) return [];
    const names = new Map(this.prizeList().map((prize) => [prize.position, prize.name]));
    return this.results
      .value()
      .map((result) => ({ ...result, name: names.get(result.prize) ?? null }));
  });
  protected readonly view = computed(() => {
    const raffle = this.raffle();
    if (!raffle) return null;
    return {
      state: RAFFLE_STATES[raffle.state],
      opens: dateTime(raffle.opensAt),
      closes: dateTime(raffle.closesAt),
      draw: dateTime(raffle.drawAt),
      organizer: this.business.info()?.name ?? 'Clínica Racing Team',
      enquiry: whatsappUrl(
        this.business.info()?.whatsapp,
        this.business.info()?.whatsappMessage,
        `Quiero consultar el sorteo "${raffle.name}".`,
      ),
    };
  });

  constructor() {
    usePageStatus(this.resource);
    usePageSeo(() => {
      const item = this.raffle();
      const path = `/sorteos/${this.slug()}`;
      return {
        path,
        title: item?.seo.title ?? `${item?.name ?? 'Sorteo'} · CRT`,
        description: item?.seo.description ?? item?.summary,
        image: item?.images[0]?.url,
        noindex: this.missing(),
        structuredData:
          item && this.siteOrigin
            ? breadcrumbs(this.siteOrigin, ['Sorteos', '/sorteos'], [item.name, path])
            : null,
      };
    });
  }

  /** At a published instant the server is asked once what the state is now. */
  protected recheck(): void {
    const state = this.raffle()?.state;
    if (!state || this.checked.has(state)) return;
    this.checked.add(state);
    this.resource.reload();
  }
}
