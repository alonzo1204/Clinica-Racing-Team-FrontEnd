import { Component, computed, inject, input, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { ContentApi } from '@api/content.api';
import { BusinessInfoStore } from '@core/content/business-info';
import { CrtLightbox } from '@shared/ui/lightbox';
import { CrtLoadState } from '@shared/ui/load-state';
import { CrtSectionHeading } from '@shared/ui/section-heading';
import { NotFound } from '../not-found/not-found';
import { usePageSeo, usePageStatus } from '../page';
import { serviceEnquiry } from '../parts/service-card';

@Component({
  selector: 'app-service-detail',
  imports: [RouterLink, CrtLightbox, CrtLoadState, CrtSectionHeading, NotFound],
  template: `
    <app-crt-load-state [resource]="resource" />
    @if (service(); as item) {
      <article class="crt-fade-in">
        <app-crt-section-heading [level]="1" [heading]="item.name">
          <p class="lead">{{ item.summary }}</p>
        </app-crt-section-heading>
        @if (item.category) {
          <p class="meta">{{ item.category }}</p>
        }
        @if (item.price) {
          <p class="price">{{ item.price }}</p>
        }
        <p class="prose">{{ item.description }}</p>
        @if (item.benefits.length) {
          <h2>Incluye</h2>
          <ul>
            @for (benefit of item.benefits; track $index) {
              <li>{{ benefit }}</li>
            }
          </ul>
        }
        @if (item.images.length) {
          <app-crt-lightbox [images]="item.images" [(index)]="viewing" />
        }
        <div class="actions">
          @if (enquiry(); as url) {
            <a class="cta" [href]="url" target="_blank" rel="noopener noreferrer"
              >Consultar por WhatsApp</a
            >
          }
          <a class="cta cta--secondary" routerLink="/servicios">Todos los servicios</a>
        </div>
      </article>
    } @else if (missing()) {
      <app-not-found />
    }
  `,
})
export class ServiceDetail {
  readonly slug = input.required<string>();

  private readonly api = inject(ContentApi);
  private readonly business = inject(BusinessInfoStore);
  protected readonly viewing = signal<number | null>(null);
  protected readonly resource = rxResource({
    params: () => this.slug(),
    stream: ({ params }) => this.api.service(params),
  });
  protected readonly service = computed(() =>
    this.resource.hasValue() ? this.resource.value() : null,
  );
  protected readonly missing = computed(
    () => this.resource.hasValue() && this.resource.value() === null,
  );
  protected readonly enquiry = computed(() => {
    const service = this.service();
    return service ? serviceEnquiry(service, this.business.info()?.whatsapp) : null;
  });

  constructor() {
    usePageStatus(this.resource);
    usePageSeo(() => {
      const item = this.service();
      return {
        path: `/servicios/${this.slug()}`,
        title: item?.seo.title ?? `${item?.name ?? 'Servicio'} · CRT`,
        description: item?.seo.description ?? item?.summary,
        image: item?.image?.url,
        noindex: this.missing(),
        structuredData: item && {
          '@context': 'https://schema.org',
          '@type': 'Service',
          name: item.name,
          description: item.summary,
        },
      };
    });
  }
}
