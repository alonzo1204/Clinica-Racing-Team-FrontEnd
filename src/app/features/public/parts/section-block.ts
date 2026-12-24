import { Component, input } from '@angular/core';
import { Section } from '@api/content.models';
import { CrtSectionHeading } from '@shared/ui/section-heading';
import { CrtMedia } from '@shared/ui/media';
import { Reveal } from '@shared/ui/reveal';
import { Cta } from './cta';

/** One published CMS section: text, points, images and its call to action. */
@Component({
  selector: 'app-section-block',
  imports: [CrtSectionHeading, CrtMedia, Reveal, Cta],
  template: `
    <section class="band" appReveal>
      <app-crt-section-heading [level]="level()" [heading]="section().title">
        @if (section().subtitle) {
          <p class="lead">{{ section().subtitle }}</p>
        }
      </app-crt-section-heading>
      @if (section().description) {
        <p class="prose">{{ section().description }}</p>
      }
      @if (section().items.length) {
        <ul class="cards">
          @for (item of section().items; track $index) {
            <li class="point">
              <h3>{{ item.title }}</h3>
              <p class="prose">{{ item.text }}</p>
            </li>
          }
        </ul>
      }
      @if (section().images.length) {
        <div class="cards">
          @for (image of section().images; track image.id) {
            <app-crt-media [image]="image" />
          }
        </div>
      }
      @if (section().cta; as cta) {
        <app-cta [link]="cta" />
      }
    </section>
  `,
})
export class SectionBlock {
  readonly section = input.required<Section>();
  readonly level = input<1 | 2>(2);
}
