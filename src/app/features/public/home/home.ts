import { Component, computed, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { ProductSummary } from '@api/catalog.models';
import { ContentApi } from '@api/content.api';
import { RaffleApi } from '@api/raffle.api';
import { MotorcycleSummary } from '@api/motorcycle.models';
import { BusinessInfoStore } from '@core/content/business-info';
import { AnimatedLogo } from '@shared/ui/animated-logo';
import { CrtLoadState } from '@shared/ui/load-state';
import { CrtMedia } from '@shared/ui/media';
import { Reveal } from '@shared/ui/reveal';
import { CrtSectionHeading } from '@shared/ui/section-heading';
import { whatsappUrl } from '@shared/util/links';
import { businessData, usePageSeo } from '../page';
import { ContactDetails, hasContact } from '../parts/contact-details';
import { Cta } from '../parts/cta';
import { MotorcycleCard } from '../parts/motorcycle-card';
import { ProductCard } from '../parts/product-card';
import { ProjectCard } from '../parts/project-card';
import { PromotionCard } from '../parts/promotion-card';
import { RaffleCard } from '../parts/raffle-card';
import { SectionBlock } from '../parts/section-block';
import { ServiceCard } from '../parts/service-card';

/** Sections of the home snapshot that introduce the workshop, in display order. */
const HOME_SECTIONS = ['HOME_INTRO', 'WHY_CHOOSE_US', 'WORKSHOP_INTRO'];

@Component({
  selector: 'app-home',
  imports: [
    RouterLink,
    AnimatedLogo,
    CrtLoadState,
    CrtMedia,
    CrtSectionHeading,
    Reveal,
    ContactDetails,
    Cta,
    MotorcycleCard,
    ProductCard,
    ProjectCard,
    PromotionCard,
    RaffleCard,
    SectionBlock,
    ServiceCard,
  ],
  templateUrl: './home.html',
  styleUrl: './home.scss',
})
export class Home {
  private readonly api = inject(ContentApi);
  private readonly business = inject(BusinessInfoStore);
  private readonly raffleApi = inject(RaffleApi);
  /** Only raffles the backend marks as featured; a failure just hides the block. */
  private readonly featured = rxResource({
    stream: () => this.raffleApi.list({ featured: true, pageSize: 3 }),
  });
  protected readonly raffles = computed(() =>
    this.featured.hasValue() ? this.featured.value().items : [],
  );

  /** The hero never waits for these: it renders with what is already known. */
  protected readonly content = rxResource({ stream: () => this.api.home() });
  private readonly campaigns = rxResource({ stream: () => this.api.promotions() });
  /** Campaigns already checked again, so a skewed clock cannot cause a request loop. */
  private readonly checked = new Set<string>();

  protected readonly home = computed(() => (this.content.hasValue() ? this.content.value() : null));
  protected readonly info = computed(() => this.home()?.info ?? this.business.info());
  protected readonly promotions = computed(() =>
    this.campaigns.hasValue() ? this.campaigns.value().items : [],
  );
  protected readonly banner = computed(
    () => this.home()?.banners.find((item) => item.placement === 'HOME_HERO') ?? null,
  );
  protected readonly secondary = computed(
    () => this.home()?.banners.filter((item) => item.placement === 'HOME_SECONDARY') ?? [],
  );
  protected readonly sections = computed(() =>
    HOME_SECTIONS.flatMap(
      (key) => this.home()?.sections.filter((section) => section.key === key) ?? [],
    ),
  );
  /** Featured products come with the home snapshot: the catalogue is never downloaded here. */
  protected readonly products = computed<readonly ProductSummary[]>(() =>
    (this.home()?.offers ?? []).flatMap((offer) =>
      offer.kind === 'product' && offer.slug
        ? [
            {
              ...offer,
              slug: offer.slug,
              name: offer.title,
              sku: offer.code,
              brand: null,
              category: null,
            },
          ]
        : [],
    ),
  );
  protected readonly motorcycles = computed<readonly MotorcycleSummary[]>(() =>
    (this.home()?.offers ?? []).flatMap((offer) =>
      offer.kind === 'motorcycle' && offer.slug
        ? [
            {
              ...offer,
              slug: offer.slug,
              brand: null,
              model: null,
              variant: null,
              year: null,
              condition: null,
              displacement: null,
              mileage: null,
              availability: offer.available ? 'AVAILABLE' : 'UNAVAILABLE',
            },
          ]
        : [],
    ),
  );
  protected readonly whatsapp = computed(() =>
    whatsappUrl(this.info()?.whatsapp, this.info()?.whatsappMessage),
  );
  protected readonly contact = computed(() => {
    const info = this.info();
    return info && hasContact(info) ? info : null;
  });
  /** Only destinations that exist: pages, or sections that have something to show. */
  protected readonly shortcuts = computed(() => [
    { label: 'Servicios', path: '/servicios' },
    { label: 'Proyectos', path: '/proyectos' },
    { label: 'Productos', path: '/productos' },
    { label: 'Motocicletas', path: '/motocicletas' },
    ...(this.promotions().length ? [{ label: 'Promociones', path: '/promociones' }] : []),
    { label: 'Contacto', path: '/contacto' },
  ]);
  protected readonly empty = computed(() => {
    const home = this.home();
    return (
      !!home &&
      !home.services.length &&
      !home.projects.length &&
      !home.sections.length &&
      !home.offers.length &&
      !this.secondary().length &&
      !this.promotions().length &&
      !this.raffles().length
    );
  });

  protected recheck(id: string): void {
    if (this.checked.has(id)) return;
    this.checked.add(id);
    this.campaigns.reload();
  }

  constructor() {
    usePageSeo(() => ({
      path: '/',
      title: this.info()?.seo.title ?? 'Clínica Racing Team',
      description: this.info()?.seo.description ?? this.info()?.description,
      image: this.banner()?.desktop?.url,
      structuredData: businessData(this.info()),
    }));
  }
}
