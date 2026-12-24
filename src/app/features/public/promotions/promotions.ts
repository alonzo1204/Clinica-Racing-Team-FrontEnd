import { Component, computed, inject } from '@angular/core';
import { rxResource, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ContentApi } from '@api/content.api';
import { SITE_ORIGIN } from '@core/config/site-origin';
import { CrtEmptyState } from '@shared/ui/empty-state';
import { CrtLoadState } from '@shared/ui/load-state';
import { Reveal } from '@shared/ui/reveal';
import { CrtSectionHeading } from '@shared/ui/section-heading';
import { usePageSeo, usePageStatus } from '../page';
import { PromotionCard } from '../parts/promotion-card';

const PAGE_SIZE = 24;

@Component({
  selector: 'app-promotions',
  imports: [RouterLink, CrtEmptyState, CrtLoadState, CrtSectionHeading, PromotionCard, Reveal],
  templateUrl: './promotions.html',
})
export class Promotions {
  private readonly api = inject(ContentApi);
  private readonly siteOrigin = inject(SITE_ORIGIN);
  private readonly params = toSignal(inject(ActivatedRoute).queryParamMap, { requireSync: true });

  protected readonly page = computed(() => {
    const value = Number(this.params().get('pagina'));
    return Number.isInteger(value) && value > 1 && value <= 100_000 ? value : 1;
  });
  protected readonly campaigns = rxResource({
    params: () => this.page(),
    stream: ({ params }) => this.api.promotions(params, PAGE_SIZE),
  });
  protected readonly result = computed(() =>
    this.campaigns.hasValue() ? this.campaigns.value() : null,
  );
  /** Campaigns already checked again, so a skewed clock cannot cause a request loop. */
  private readonly checked = new Set<string>();

  constructor() {
    usePageStatus(this.campaigns);
    usePageSeo(() => {
      const page = this.page();
      const path = page > 1 ? `/promociones?pagina=${page}` : '/promociones';
      return {
        path,
        title: page > 1 ? `Promociones · Página ${page} · CRT` : 'Promociones vigentes · CRT',
        description:
          'Promociones vigentes de Clínica Racing Team en repuestos y motocicletas. Consulta por WhatsApp.',
        structuredData: this.siteOrigin ? breadcrumbs(this.siteOrigin) : null,
      };
    });
  }

  /** The backend decides what is still current. */
  protected recheck(id: string): void {
    if (this.checked.has(id)) return;
    this.checked.add(id);
    this.campaigns.reload();
  }
}

const breadcrumbs = (origin: string) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Inicio', item: `${origin}/` },
    { '@type': 'ListItem', position: 2, name: 'Promociones', item: `${origin}/promociones` },
  ],
});
