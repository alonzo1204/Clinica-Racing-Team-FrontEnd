import { Component, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { ContentApi } from '@api/content.api';
import { BusinessInfoStore } from '@core/content/business-info';
import { CrtEmptyState } from '@shared/ui/empty-state';
import { CrtLoadState } from '@shared/ui/load-state';
import { CrtSectionHeading } from '@shared/ui/section-heading';
import { usePageSeo, usePageStatus } from '../page';
import { ServiceCard } from '../parts/service-card';

@Component({
  selector: 'app-services',
  imports: [CrtEmptyState, CrtLoadState, CrtSectionHeading, ServiceCard],
  template: `
    <app-crt-section-heading [level]="1" heading="Servicios" />
    <app-crt-load-state [resource]="services" />
    @if (services.hasValue()) {
      <ul class="cards crt-stagger">
        @for (service of services.value(); track service.slug) {
          <li><app-service-card [service]="service" /></li>
        }
      </ul>
      @if (!services.value()!.length) {
        <app-crt-empty-state heading="Aún no hay servicios publicados">
          <p>Vuelve pronto o contáctanos para más información.</p>
        </app-crt-empty-state>
      }
    }
  `,
})
export class Services {
  private readonly api = inject(ContentApi);
  private readonly business = inject(BusinessInfoStore);
  protected readonly services = rxResource({ stream: () => this.api.services() });

  constructor() {
    usePageStatus(this.services);
    usePageSeo(() => ({
      path: '/servicios',
      title: 'Servicios · CRT',
      description:
        this.business.info()?.seo.description ??
        'Servicios publicados por Clínica Racing Team para tu motocicleta.',
    }));
  }
}
