import { Component, computed, inject, input, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { ContentApi } from '@api/content.api';
import { CrtLightbox } from '@shared/ui/lightbox';
import { CrtLoadState } from '@shared/ui/load-state';
import { CrtSectionHeading } from '@shared/ui/section-heading';
import { NotFound } from '../not-found/not-found';
import { usePageSeo, usePageStatus } from '../page';

@Component({
  selector: 'app-project-detail',
  imports: [RouterLink, CrtLightbox, CrtLoadState, CrtSectionHeading, NotFound],
  template: `
    <app-crt-load-state [resource]="resource" />
    @if (project(); as item) {
      <article class="crt-fade-in">
        <app-crt-section-heading [level]="1" [heading]="item.title" />
        @if (details()) {
          <p class="meta">{{ details() }}</p>
        }
        <p class="prose">{{ item.description }}</p>
        <app-crt-lightbox [images]="captioned()" [(index)]="viewing" />
        <p><a class="cta cta--secondary" routerLink="/proyectos">Todos los proyectos</a></p>
      </article>
    } @else if (missing()) {
      <app-not-found />
    }
  `,
})
export class ProjectDetail {
  readonly slug = input.required<string>();

  private readonly api = inject(ContentApi);
  protected readonly viewing = signal<number | null>(null);
  protected readonly resource = rxResource({
    params: () => this.slug(),
    stream: ({ params }) => this.api.project(params),
  });
  protected readonly project = computed(() =>
    this.resource.hasValue() ? this.resource.value() : null,
  );
  protected readonly missing = computed(
    () => this.resource.hasValue() && this.resource.value() === null,
  );
  protected readonly details = computed(() => {
    const item = this.project();
    return [item?.vehicle, item?.category, item?.date].filter(Boolean).join(' · ');
  });
  /** Before/after and process stages become part of the image description. */
  protected readonly captioned = computed(
    () =>
      this.project()?.images.map((image) => ({
        ...image,
        alt: image.stage ? `${image.stage}: ${image.alt}` : image.alt,
      })) ?? [],
  );

  constructor() {
    usePageStatus(this.resource);
    usePageSeo(() => ({
      path: `/proyectos/${this.slug()}`,
      title: this.project()?.seo.title ?? `${this.project()?.title ?? 'Proyecto'} · CRT`,
      description: this.project()?.seo.description ?? this.project()?.description.slice(0, 160),
      image: this.project()?.cover?.url,
      noindex: this.missing(),
    }));
  }
}
