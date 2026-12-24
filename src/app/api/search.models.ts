import { ContentImage } from './content.models';

/** Every domain the public search publishes. Promotions and raffles are not searchable. */
export type SearchKind = 'product' | 'motorcycle' | 'service' | 'category' | 'brand' | 'model';

export interface SearchTarget {
  readonly path: string;
  readonly query?: Readonly<Record<string, string>>;
}

export interface SearchHit {
  readonly id: string;
  readonly kind: SearchKind;
  readonly slug: string;
  readonly title: string;
  /** Public identifier of a product or motorcycle. */
  readonly code: string | null;
  /** `null` on a product or motorcycle: the price is given on request. */
  readonly price: string | null;
  readonly previousPrice: string | null;
  readonly saving: string | null;
  readonly promotion: string | null;
  readonly availability: string | null;
  readonly image: ContentImage | null;
  readonly target: SearchTarget;
}

export interface SearchGroup {
  readonly kind: SearchKind;
  readonly label: string;
  readonly hits: readonly SearchHit[];
}

/** The API publishes no total, so only "is there probably another page" can be known. */
export interface SearchPage {
  readonly items: readonly SearchHit[];
  readonly hasNext: boolean;
}
