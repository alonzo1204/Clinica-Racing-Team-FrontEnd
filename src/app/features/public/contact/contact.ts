import { Component, computed, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { ContentApi } from '@api/content.api';
import { BusinessInfoStore } from '@core/content/business-info';
import { CrtEmptyState } from '@shared/ui/empty-state';
import { CrtLoadState } from '@shared/ui/load-state';
import { CrtSectionHeading } from '@shared/ui/section-heading';
import { businessData, usePageSeo, usePageStatus } from '../page';
import { ContactDetails, hasContact } from '../parts/contact-details';
import { SectionBlock } from '../parts/section-block';

@Component({
  selector: 'app-contact',
  imports: [CrtEmptyState, CrtLoadState, CrtSectionHeading, ContactDetails, SectionBlock],
  template: `
    <app-crt-section-heading [level]="1" heading="Contacto">
      @if (business.info()?.contact; as text) {
        <p class="prose">{{ text }}</p>
      }
    </app-crt-section-heading>
    @if (intro.hasValue() && intro.value(); as section) {
      <app-section-block [section]="section" />
    }
    <app-crt-load-state [resource]="business.resource" />
    @if (business.info()) {
      @if (contact(); as data) {
        <app-contact-details [info]="data" />
      } @else {
        <app-crt-empty-state heading="Datos de contacto en preparación">
          <p>Muy pronto publicaremos nuestros canales de atención.</p>
        </app-crt-empty-state>
      }
    }
  `,
})
export class Contact {
  private readonly api = inject(ContentApi);
  protected readonly business = inject(BusinessInfoStore);
  protected readonly intro = rxResource({ stream: () => this.api.section('CONTACT_INTRO') });
  protected readonly contact = computed(() => {
    const info = this.business.info();
    return info && hasContact(info) ? info : null;
  });

  constructor() {
    usePageStatus(this.business.resource);
    usePageSeo(() => ({
      path: '/contacto',
      title: 'Contacto · CRT',
      description:
        this.business.info()?.contact ??
        this.business.info()?.seo.description ??
        'Canales de contacto, dirección y horarios de Clínica Racing Team.',
      structuredData: businessData(this.business.info()),
    }));
  }
}
