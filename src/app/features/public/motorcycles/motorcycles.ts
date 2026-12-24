import { Component, computed, effect, inject, linkedSignal, signal } from '@angular/core';
import { rxResource, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ContentApi } from '@api/content.api';
import { MotorcycleApi } from '@api/motorcycle.api';
import {
  AVAILABILITY,
  CONDITIONS,
  isFiltered,
  readFilters,
  SEGMENTS,
  ShowroomFilters,
  SORTS,
  sortParam,
  toQueryParams,
} from '@api/motorcycle.query';
import { SITE_ORIGIN } from '@core/config/site-origin';
import { ExperiencePreferencesService } from '@core/experience/experience-preferences';
import { SoundService } from '@core/experience/sound';
import { CrtButton } from '@shared/ui/button';
import { CrtEmptyState } from '@shared/ui/empty-state';
import { CrtLoadState } from '@shared/ui/load-state';
import { CrtMedia } from '@shared/ui/media';
import { usePageSeo, usePageStatus } from '../page';
import { MotorcycleCard } from '../parts/motorcycle-card';
import { LastShowroomView } from './last-view';
import { breadcrumbList } from './motorcycle-structured-data';

/** Numeric ranges of the filter form, as published by the API. */
const RANGES = [
  { name: 'anioMin', key: 'minYear', label: 'Año desde' },
  { name: 'anioMax', key: 'maxYear', label: 'Año hasta' },
  { name: 'ccMin', key: 'minCc', label: 'Cilindrada mínima (cc)' },
  { name: 'ccMax', key: 'maxCc', label: 'Cilindrada máxima (cc)' },
  { name: 'kmMin', key: 'minMileage', label: 'Kilometraje mínimo' },
  { name: 'kmMax', key: 'maxMileage', label: 'Kilometraje máximo' },
  { name: 'precioMin', key: 'minPrice', label: 'Precio mínimo' },
  { name: 'precioMax', key: 'maxPrice', label: 'Precio máximo' },
] as const;

@Component({
  selector: 'app-motorcycles',
  imports: [RouterLink, CrtButton, CrtEmptyState, CrtLoadState, CrtMedia, MotorcycleCard],
  templateUrl: './motorcycles.html',
  styleUrl: './motorcycles.scss',
})
export class Motorcycles {
  private readonly api = inject(MotorcycleApi);
  private readonly content = inject(ContentApi);
  private readonly router = inject(Router);
  private readonly siteOrigin = inject(SITE_ORIGIN);
  private readonly lastView = inject(LastShowroomView);
  private readonly sound = inject(SoundService);
  private readonly params = toSignal(inject(ActivatedRoute).queryParamMap, { requireSync: true });

  protected readonly soundEnabled = inject(ExperiencePreferencesService).soundEnabled;
  protected readonly sorts = SORTS;
  protected readonly conditions = CONDITIONS;
  protected readonly availability = AVAILABILITY;
  protected readonly ranges = RANGES;
  protected readonly filters = computed(() => readFilters((name) => this.params().get(name)), {
    // The same filters written differently must not ask the API again.
    equal: (a, b) => JSON.stringify(toQueryParams(a)) === JSON.stringify(toQueryParams(b)),
  });
  protected readonly filtered = computed(() => isFiltered(this.filters()));
  protected readonly filtersOpen = signal(false);

  /** A new request cancels the one still in flight. */
  protected readonly list = rxResource({
    params: () => this.filters(),
    stream: ({ params }) => this.api.list(params),
  });
  protected readonly result = computed(() => (this.list.hasValue() ? this.list.value() : null));
  private readonly facetsResource = rxResource({ stream: () => this.api.facets() });
  protected readonly facets = computed(() =>
    this.facetsResource.hasValue() ? this.facetsResource.value() : null,
  );
  private readonly bannerResource = rxResource({
    stream: () => this.content.banner('MOTORCYCLES'),
  });
  protected readonly banner = computed(() =>
    this.bannerResource.hasValue() ? this.bannerResource.value() : null,
  );

  /** Brand chosen in the form, before the filters are applied: it narrows the models. */
  protected readonly brand = linkedSignal(() => this.filters().brandId ?? '');
  protected readonly models = computed(() =>
    (this.facets()?.models ?? []).filter(
      (model) => !this.brand() || model.brandId === this.brand(),
    ),
  );
  protected readonly segment = computed(
    () => SEGMENTS.find((item) => item.api === this.filters().segment)?.param,
  );

  constructor() {
    effect(() => (this.lastView.params = toQueryParams(this.filters())));
    usePageStatus(this.list);
    usePageSeo(() => {
      const { page } = this.filters();
      const path = page > 1 ? `/motocicletas?pagina=${page}` : '/motocicletas';
      return {
        path,
        title:
          page > 1 ? `Motocicletas · Página ${page} · CRT` : 'Motocicletas nuevas y usadas · CRT',
        description:
          'Motocicletas nuevas y usadas publicadas por Clínica Racing Team. Consulta por WhatsApp.',
        image: this.banner()?.desktop?.url,
        // Filter combinations are endless variations of the same list.
        noindex: isFiltered({ ...this.filters(), page: 1 }),
        structuredData: breadcrumbList(this.siteOrigin, [
          { name: 'Inicio', path: '/' },
          { name: 'Motocicletas', path: '/motocicletas' },
        ]),
      };
    });
  }

  protected pageParams(page: number): Record<string, string> {
    return toQueryParams({ ...this.filters(), page });
  }

  protected conditionParams(condition?: ShowroomFilters['condition']): Record<string, string> {
    return toQueryParams({ ...this.filters(), condition, page: 1 });
  }

  protected apply(event: Event): void {
    event.preventDefault();
    const data = new FormData(event.target as HTMLFormElement);
    const filters = readFilters((name) => {
      const value = data.get(name);
      return typeof value === 'string' ? value : null;
    });
    this.filtersOpen.set(false);
    this.go(filters);
  }

  protected sortBy(value: string): void {
    const sort = SORTS.find((item) => item.param === value)?.api ?? 'recent';
    this.go({ ...this.filters(), sort, page: 1 });
  }

  protected sortValue(): string {
    return sortParam(this.filters().sort);
  }

  protected startEngine(): void {
    void this.sound.play('ENGINE_START');
  }

  private go(filters: ShowroomFilters): void {
    void this.router.navigate(['/motocicletas'], { queryParams: toQueryParams(filters) });
  }
}
