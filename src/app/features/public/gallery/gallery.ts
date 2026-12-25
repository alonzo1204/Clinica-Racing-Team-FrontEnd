import { Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { ContentApi } from '@api/content.api';
import { CrtEmptyState } from '@shared/ui/empty-state';
import { CrtLightbox } from '@shared/ui/lightbox';
import { CrtLoadState } from '@shared/ui/load-state';
import { CrtSectionHeading } from '@shared/ui/section-heading';
import { usePageSeo, usePageStatus } from '../page';

@Component({
  selector: 'app-gallery',
  imports: [CrtEmptyState, CrtLightbox, CrtLoadState, CrtSectionHeading],
  template: `
    <app-crt-section-heading [level]="1" heading="Galería" />
    <app-crt-load-state [resource]="projects" />
    @if (projects.hasValue()) {
      @if (images().length) {
        <app-crt-lightbox [images]="images()" [(index)]="viewing" />
      } @else {
        <app-crt-empty-state heading="Aún no hay imágenes publicadas">
          <p>Vuelve pronto para ver la galería.</p>
        </app-crt-empty-state>
      }
    }
  `,
})
export class Gallery {
  private readonly api = inject(ContentApi);
  protected readonly viewing = signal<number | null>(null);
  protected readonly projects = rxResource({ stream: () => this.api.projects() });
  protected readonly images = computed(() =>
    this.projects.hasValue()
      ? (this.projects.value() ?? []).flatMap((project) =>
          project.images.map((image) => ({
            ...image,
            alt: image.alt || project.title,
          })),
        )
      : [],
  );

  constructor() {
    usePageStatus(this.projects);
    usePageSeo(() => ({
      path: '/galeria',
      title: 'Galería · CRT',
      description: 'Fotografías de trabajos publicados por Clínica Racing Team.',
      image: this.images()[0]?.url,
    }));
  }
}
