import { Component, computed, inject, input } from '@angular/core';
import { AdminMediaApi } from '@api/admin/admin-media.api';
import { FormValues } from './form/fields';

/**
 * Approximation of the public presentation at two widths. Plain text interpolation only: the
 * CMS has no HTML, so nothing is ever rendered as markup.
 */
@Component({
  selector: 'app-admin-preview',
  template: `
    <h2>Vista previa</h2>
    <p>Orientativa: la web pública aplica su propio diseño.</p>
    <div class="frames">
      @for (frame of frames; track frame.label) {
        <figure [class]="frame.class">
          <figcaption>{{ frame.label }}</figcaption>
          @if (image(frame.class); as src) {
            <img [src]="src" alt="" loading="lazy" />
          }
          <strong>{{ view().title || 'Sin título' }}</strong>
          @if (view().subtitle) {
            <span>{{ view().subtitle }}</span>
          }
          <p>{{ view().text }}</p>
          @if (view().cta) {
            <span class="cta">{{ view().cta }}</span>
          }
        </figure>
      }
    </div>
  `,
  styles: `
    .frames {
      display: flex;
      flex-wrap: wrap;
      align-items: flex-start;
      gap: var(--crt-space-4);
    }
    figure {
      display: grid;
      gap: var(--crt-space-2);
      margin: 0;
      padding: var(--crt-space-3);
      border: var(--crt-border-width) dashed var(--crt-border-strong);
      overflow-wrap: anywhere;
    }
    .desktop {
      flex: 1 1 24rem;
    }
    .mobile {
      width: min(100%, 18rem);
    }
    figcaption {
      font-size: var(--crt-text-sm);
      color: var(--crt-text-muted);
    }
    img {
      width: 100%;
      max-height: 14rem;
      object-fit: cover;
    }
    p {
      margin: 0;
      white-space: pre-line;
    }
    .cta {
      justify-self: start;
      padding: var(--crt-space-1) var(--crt-space-3);
      border: var(--crt-border-width) solid var(--crt-accent);
      font-weight: 600;
    }
  `,
})
export class AdminContentPreview {
  readonly value = input.required<FormValues>();
  private readonly media = inject(AdminMediaApi);

  protected readonly frames = [
    { label: 'Escritorio', class: 'desktop' },
    { label: 'Móvil', class: 'mobile' },
  ];

  protected readonly view = computed(() => {
    const content = (this.value()['content'] ?? {}) as FormValues;
    const cta = (content['cta'] ?? {}) as FormValues;
    return {
      title: String(content['title'] ?? content['name'] ?? ''),
      subtitle: String(content['subtitle'] ?? content['summary'] ?? ''),
      text: String(content['description'] ?? ''),
      cta: cta['type'] ? String(cta['label'] ?? '') : '',
    };
  });

  protected image(frame: string): string | null {
    const images = (this.value()['images'] ?? []) as { slot: string; mediaId: string }[];
    const wanted = frame === 'mobile' ? ['mobile', 'desktop'] : ['desktop'];
    const found =
      wanted.map((slot) => images.find((i) => i.slot === slot)).find(Boolean) ??
      images.find((i) => i.slot !== 'og' && i.slot !== 'mobile');
    return found ? this.media.thumbnail(found.mediaId) : null;
  }
}
