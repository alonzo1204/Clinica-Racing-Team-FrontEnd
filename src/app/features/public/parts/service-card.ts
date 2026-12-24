import { Component, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Service } from '@api/content.models';
import { BusinessInfoStore } from '@core/content/business-info';
import { CrtCard } from '@shared/ui/card';
import { CrtMedia } from '@shared/ui/media';
import { whatsappUrl } from '@shared/util/links';

/** WhatsApp consultation about one service: the link the CMS configured, or one built here. */
export function serviceEnquiry(service: Service, number: string | null | undefined) {
  return (
    service.whatsappUrl ?? whatsappUrl(number, `Hola, quiero consultar sobre: ${service.name}`)
  );
}

@Component({
  selector: 'app-service-card',
  imports: [RouterLink, CrtCard, CrtMedia],
  template: `
    <app-crt-card interactive>
      <app-crt-media [image]="service().image" />
      <h3>
        <a [routerLink]="['/servicios', service().slug]">{{ service().name }}</a>
      </h3>
      <p>{{ service().summary }}</p>
      @if (service().price; as price) {
        <p class="price">{{ price }}</p>
      }
      @if (enquiry(); as url) {
        <a class="cta cta--secondary" [href]="url" target="_blank" rel="noopener noreferrer"
          >Consultar<span class="crt-sr-only"> sobre {{ service().name }} por WhatsApp</span></a
        >
      }
    </app-crt-card>
  `,
})
export class ServiceCard {
  readonly service = input.required<Service>();
  private readonly business = inject(BusinessInfoStore);
  protected readonly enquiry = () => serviceEnquiry(this.service(), this.business.info()?.whatsapp);
}
