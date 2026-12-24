/** View models for public content. Only validated, displayable values survive the mapping. */
export interface ContentImage {
  readonly id: string;
  readonly alt: string;
  readonly url: string;
  readonly srcset: string;
}

export interface Link {
  readonly label: string;
  readonly url: string;
  readonly internal: boolean;
}

export interface SeoFields {
  readonly title: string | null;
  readonly description: string | null;
}

export interface BusinessInfo {
  readonly name: string | null;
  readonly description: string | null;
  readonly phones: readonly string[];
  readonly whatsapp: string | null;
  readonly whatsappMessage: string | null;
  readonly email: string | null;
  readonly address: string | null;
  readonly mapUrl: string | null;
  readonly hours: readonly { readonly day: string; readonly slots: string }[];
  readonly social: readonly { readonly label: string; readonly url: string }[];
  readonly seo: SeoFields;
  readonly contact: string | null;
  readonly footer: string | null;
}

export interface Service {
  readonly slug: string;
  readonly name: string;
  readonly summary: string;
  readonly description: string;
  readonly category: string | null;
  readonly benefits: readonly string[];
  readonly price: string | null;
  readonly image: ContentImage | null;
  readonly images: readonly ContentImage[];
  /** Link the backend built with the message configured for this service. */
  readonly whatsappUrl: string | null;
  readonly seo: SeoFields;
}

export interface ProjectImage extends ContentImage {
  readonly stage: string | null;
}

export interface Project {
  readonly slug: string;
  readonly title: string;
  readonly description: string;
  readonly category: string | null;
  readonly vehicle: string | null;
  readonly date: string | null;
  readonly cover: ProjectImage | null;
  readonly images: readonly ProjectImage[];
  readonly seo: SeoFields;
}

export interface Section {
  readonly key: string;
  readonly title: string;
  readonly subtitle: string | null;
  readonly description: string;
  readonly items: readonly { readonly title: string; readonly text: string }[];
  readonly cta: Link | null;
  readonly images: readonly ContentImage[];
  readonly seo: SeoFields;
}

export interface Banner {
  readonly id: string;
  readonly placement: string;
  readonly title: string;
  readonly subtitle: string | null;
  readonly description: string | null;
  readonly cta: Link | null;
  readonly desktop: ContentImage | null;
  readonly mobile: ContentImage | null;
}

/** Featured product or motorcycle. */
export interface Offer {
  readonly id: string;
  readonly slug: string | null;
  readonly code: string | null;
  readonly kind: 'product' | 'motorcycle';
  readonly available: boolean;
  readonly title: string;
  readonly price: string | null;
  readonly previousPrice: string | null;
  readonly saving: string | null;
  readonly promotion: string | null;
  readonly image: ContentImage | null;
}

export interface Promotion {
  readonly id: string;
  readonly name: string;
  readonly description: string | null;
  readonly benefit: string | null;
  readonly startsOn: string | null;
  /** ISO instant published by the backend. */
  readonly endsAt: string;
}

/** Campaign applied to one product or motorcycle. */
export interface Campaign {
  readonly name: string;
  readonly description: string | null;
  readonly endsAt: string;
}

export interface PromotionPage {
  readonly items: readonly Promotion[];
  readonly hasNext: boolean;
}

export interface HomeContent {
  readonly info: BusinessInfo;
  readonly banners: readonly Banner[];
  readonly services: readonly Service[];
  readonly projects: readonly Project[];
  readonly sections: readonly Section[];
  readonly offers: readonly Offer[];
}
