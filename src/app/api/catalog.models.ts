import { Campaign, ContentImage, SeoFields } from './content.models';

/** What a product card shows. Published values only; `null` means "not published". */
export interface ProductSummary {
  readonly id: string;
  readonly slug: string;
  readonly name: string;
  /** Public identifier. */
  readonly sku: string | null;
  readonly brand: string | null;
  readonly category: string | null;
  /** `null`: the price is given on request. */
  readonly price: string | null;
  readonly previousPrice: string | null;
  readonly saving: string | null;
  readonly promotion: string | null;
  readonly available: boolean;
  readonly image: ContentImage | null;
}

export interface ProductIdentifier {
  readonly label: string;
  readonly code: string;
  readonly context: string | null;
}

export interface Compatibility {
  readonly manufacturer: string;
  readonly model: string;
  readonly generation: string | null;
  readonly variant: string | null;
  readonly years: string;
  readonly notes: string | null;
}

export interface Product extends ProductSummary {
  readonly sku: string;
  readonly summary: string;
  readonly description: string;
  readonly categoryId: string | null;
  readonly images: readonly ContentImage[];
  readonly identifiers: readonly ProductIdentifier[];
  readonly attributes: Readonly<Record<string, unknown>>;
  readonly universalFit: boolean;
  readonly compatibilities: readonly Compatibility[];
  /** Current price as published (`"120.00"`) for structured data. */
  readonly offer: { readonly amount: string; readonly currency: string } | null;
  readonly seo: SeoFields;
  readonly campaign: Campaign | null;
}

export interface AttributeDefinition {
  readonly key: string;
  readonly name: string;
  readonly unit: string | null;
  readonly type: 'TEXT' | 'NUMBER' | 'BOOLEAN' | 'SELECT' | 'MULTI_SELECT';
  readonly options: readonly string[];
  readonly filterable: boolean;
}

export interface Category {
  readonly id: string;
  readonly name: string;
  readonly attributes: readonly AttributeDefinition[];
}

export interface Brand {
  readonly id: string;
  readonly name: string;
}

export interface Facets {
  readonly brands: readonly Brand[];
  readonly categories: readonly Category[];
}

/** The API publishes no total, so only "is there probably another page" can be known. */
export interface ProductPage {
  readonly items: readonly ProductSummary[];
  readonly hasNext: boolean;
}
