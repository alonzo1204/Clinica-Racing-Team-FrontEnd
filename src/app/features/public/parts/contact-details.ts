import { Component, computed, input } from '@angular/core';
import { BusinessInfo } from '@api/content.models';
import { phoneDigits, whatsappUrl } from '@shared/util/links';

/** Configured contact channels only; absent values are simply not listed. */
@Component({
  selector: 'app-contact-details',
  template: `
    @let data = info();
    <dl class="contact">
      @if (whatsapp(); as url) {
        <div>
          <dt>WhatsApp</dt>
          <dd>
            <a [href]="url" target="_blank" rel="noopener noreferrer">{{ data.whatsapp }}</a>
          </dd>
        </div>
      }
      @if (data.phones.length) {
        <div>
          <dt>Teléfono</dt>
          @for (phone of data.phones; track phone) {
            <dd>
              <a [href]="'tel:+' + digits(phone)">{{ phone }}</a>
            </dd>
          }
        </div>
      }
      @if (data.email) {
        <div>
          <dt>Correo</dt>
          <dd>
            <a [href]="'mailto:' + data.email">{{ data.email }}</a>
          </dd>
        </div>
      }
      @if (data.address || data.mapUrl) {
        <div>
          <dt>Dirección</dt>
          @if (data.address) {
            <dd>{{ data.address }}</dd>
          }
          @if (data.mapUrl) {
            <dd>
              <a [href]="data.mapUrl" target="_blank" rel="noopener noreferrer">Ver en el mapa</a>
            </dd>
          }
        </div>
      }
      @if (data.hours.length) {
        <div>
          <dt>Horarios</dt>
          @for (entry of data.hours; track entry.day) {
            <dd>{{ entry.day }}: {{ entry.slots }}</dd>
          }
        </div>
      }
      @if (data.social.length) {
        <div>
          <dt>Redes sociales</dt>
          @for (network of data.social; track network.label) {
            <dd>
              <a [href]="network.url" target="_blank" rel="noopener noreferrer">{{
                network.label
              }}</a>
            </dd>
          }
        </div>
      }
    </dl>
  `,
})
export class ContactDetails {
  readonly info = input.required<BusinessInfo>();
  protected readonly digits = phoneDigits;
  protected readonly whatsapp = computed(() =>
    whatsappUrl(this.info().whatsapp, this.info().whatsappMessage),
  );
}

export const hasContact = (info: BusinessInfo) =>
  !!(
    info.whatsapp ||
    info.phones.length ||
    info.email ||
    info.address ||
    info.mapUrl ||
    info.hours.length ||
    info.social.length
  );
