import { DOCUMENT, inject, Injectable } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { SITE_ORIGIN } from '@core/config/site-origin';

export interface PageSeo {
  readonly title: string;
  readonly path: string;
  readonly description?: string | null;
  /** Site relative image address. */
  readonly image?: string | null;
  readonly noindex?: boolean;
  /** Only facts that come from published data. */
  readonly structuredData?: Record<string, unknown> | null;
}

const SITE_NAME = 'Clínica Racing Team';
/** Card shown when a page without its own picture is shared. */
const SHARE_CARD = '/assets/og-card.jpg';

/** Head tags of the public pages. Absolute URLs exist only when a domain is configured. */
@Injectable({ providedIn: 'root' })
export class Seo {
  private readonly title = inject(Title);
  private readonly meta = inject(Meta);
  private readonly document = inject(DOCUMENT);
  private readonly origin = inject(SITE_ORIGIN);

  set(page: PageSeo): void {
    const url = this.origin && !page.noindex ? this.origin + page.path : null;
    const image = this.origin ? this.origin + (page.image || SHARE_CARD) : null;
    this.title.setTitle(page.title);
    this.tag('name', 'description', page.description);
    this.tag('name', 'robots', page.noindex ? 'noindex' : null);
    this.tag('property', 'og:type', 'website');
    this.tag('property', 'og:locale', 'es_PE');
    this.tag('property', 'og:site_name', SITE_NAME);
    this.tag('property', 'og:title', page.title);
    this.tag('property', 'og:description', page.description);
    this.tag('property', 'og:url', url);
    this.tag('property', 'og:image', image);
    this.tag('name', 'twitter:card', image ? 'summary_large_image' : 'summary');
    this.tag('name', 'twitter:title', page.title);
    this.tag('name', 'twitter:description', page.description);
    this.tag('name', 'twitter:image', image);
    this.canonical(url);
    this.structuredData(page.structuredData);
  }

  /** Removes everything page specific when leaving the public area. */
  clear(): void {
    for (const name of ['description', 'robots', 'twitter:card', 'twitter:title']) {
      this.meta.removeTag(`name="${name}"`);
    }
    for (const name of ['twitter:description', 'twitter:image']) {
      this.meta.removeTag(`name="${name}"`);
    }
    for (const name of ['type', 'locale', 'site_name', 'title', 'description', 'url', 'image']) {
      this.meta.removeTag(`property="og:${name}"`);
    }
    this.canonical(null);
    this.structuredData(null);
  }

  private tag(attribute: 'name' | 'property', key: string, content?: string | null): void {
    if (content) this.meta.updateTag({ [attribute]: key, content });
    else this.meta.removeTag(`${attribute}="${key}"`);
  }

  private canonical(url: string | null): void {
    let element = this.document.head.querySelector('link[rel="canonical"]');
    if (!url) {
      element?.remove();
      return;
    }
    if (!element) {
      element = this.document.createElement('link');
      element.setAttribute('rel', 'canonical');
      this.document.head.appendChild(element);
    }
    element.setAttribute('href', url);
  }

  private structuredData(data: Record<string, unknown> | null | undefined): void {
    this.document.head.querySelector('script[data-crt-jsonld]')?.remove();
    if (!data) return;
    const script = this.document.createElement('script');
    script.setAttribute('type', 'application/ld+json');
    script.setAttribute('data-crt-jsonld', '');
    // Escaped so that no content can close the script element in server rendered HTML.
    script.textContent = JSON.stringify(data).replace(/</g, '\\u003c');
    this.document.head.appendChild(script);
  }
}
