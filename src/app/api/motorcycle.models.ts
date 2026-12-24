import { Campaign, ContentImage, SeoFields } from './content.models';

export type MotorcycleAvailability = 'AVAILABLE' | 'SOLD' | 'UNAVAILABLE';

/** What a motorcycle card shows. Compact offers (home, related) publish only some of it. */
export interface MotorcycleSummary {
  readonly id: string;
  readonly slug: string;
  readonly title: string;
  /** Public commercial identifier. */
  readonly code: string | null;
  readonly brand: string | null;
  readonly model: string | null;
  readonly variant: string | null;
  readonly year: number | null;
  readonly condition: 'NEW' | 'USED' | null;
  readonly displacement: string | null;
  readonly mileage: string | null;
  /** `null`: the price is given on request. */
  readonly price: string | null;
  readonly previousPrice: string | null;
  readonly saving: string | null;
  readonly promotion: string | null;
  readonly availability: MotorcycleAvailability;
  readonly image: ContentImage | null;
}

export interface SpecGroup {
  readonly name: string;
  readonly items: readonly { readonly name: string; readonly value: string }[];
}

export interface Motorcycle extends MotorcycleSummary {
  readonly brand: string;
  readonly model: string;
  readonly year: number;
  readonly condition: 'NEW' | 'USED';
  readonly generation: string | null;
  readonly segment: string | null;
  readonly summary: string;
  readonly description: string;
  readonly images: readonly ContentImage[];
  readonly shareImage: ContentImage | null;
  /** General facts of this unit, beyond the headline ones. */
  readonly facts: readonly { readonly name: string; readonly value: string }[];
  readonly equipment: readonly string[];
  readonly specifications: readonly SpecGroup[];
  /** Published values for structured data. */
  readonly data: {
    readonly offer: { readonly amount: string; readonly currency: string } | null;
    readonly mileageKm: number | null;
    readonly displacementCc: number | null;
    readonly manufactureYear: number | null;
    readonly color: string | null;
  };
  readonly seo: SeoFields;
  readonly campaign: Campaign | null;
}

export interface MotorcycleModel {
  readonly id: string;
  readonly brandId: string;
  readonly label: string;
}

/** Only values that have published units. */
export interface ShowroomFacets {
  readonly brands: readonly { readonly id: string; readonly name: string }[];
  readonly models: readonly MotorcycleModel[];
  readonly segments: readonly { readonly value: string; readonly label: string }[];
}

/** The API publishes no total, so only "is there probably another page" can be known. */
export interface MotorcyclePage {
  readonly items: readonly MotorcycleSummary[];
  readonly hasNext: boolean;
}
