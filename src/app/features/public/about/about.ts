import { Component, computed, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { ContentApi } from '@api/content.api';
import { CrtEmptyState } from '@shared/ui/empty-state';
import { CrtLoadState } from '@shared/ui/load-state';
import { CrtSectionHeading } from '@shared/ui/section-heading';
import { usePageSeo, usePageStatus } from '../page';
import { SectionBlock } from '../parts/section-block';

/**
 * History, mission, team and facilities come from the `ABOUT_US` CMS section (text, points and
 * images); the contract has no dedicated fields for them.
 */
@Component({
  selector: 'app-about',
  imports: [CrtEmptyState, CrtLoadState, CrtSectionHeading, SectionBlock],
  template: `
    @if (!about()) {
      <app-crt-section-heading [level]="1" heading="Nosotros" />
    }
    <app-crt-load-state [resource]="main" />
    @if (about(); as section) {
      <app-section-block [section]="section" [level]="1" />
    } @else if (main.hasValue()) {
      <app-crt-empty-state heading="Estamos preparando esta página">
        <p>Muy pronto encontrarás aquí nuestra historia.</p>
      </app-crt-empty-state>
    }
    @for (section of extra(); track section.key) {
      <app-section-block [section]="section" />
    }
  `,
})
export class About {
  private readonly api = inject(ContentApi);
  protected readonly main = rxResource({ stream: () => this.api.section('ABOUT_US') });
  private readonly why = rxResource({ stream: () => this.api.section('WHY_CHOOSE_US') });
  private readonly faq = rxResource({ stream: () => this.api.section('FAQ') });

  protected readonly about = computed(() => (this.main.hasValue() ? this.main.value() : null));
  protected readonly extra = computed(() =>
    [this.why, this.faq].flatMap((source) => (source.hasValue() && source.value()) || []),
  );

  constructor() {
    // An unpublished section is an empty page, not a missing one.
    usePageStatus(this.main, { missingIsEmpty: true });
    usePageSeo(() => ({
      path: '/nosotros',
      title: this.about()?.seo.title ?? 'Nosotros · CRT',
      description: this.about()?.seo.description ?? this.about()?.subtitle,
      image: this.about()?.images[0]?.url,
    }));
  }
}
