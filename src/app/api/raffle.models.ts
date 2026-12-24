import { ContentImage, SeoFields } from './content.models';

export const RAFFLE_STATES = {
  SCHEDULED: 'Próximo',
  OPEN: 'Abierto',
  PAUSED: 'En pausa',
  SALES_CLOSED: 'Venta cerrada',
  RECONCILING: 'En verificación',
  READY_TO_DRAW: 'Por sortearse',
  COMPLETED: 'Finalizado',
  CANCELLED: 'Cancelado',
} as const;

export type RaffleState = keyof typeof RAFFLE_STATES;

/** The only states the public list can filter by. */
export const RAFFLE_FILTERS = ['OPEN', 'SCHEDULED', 'PAUSED', 'SALES_CLOSED'] as const;
export type RaffleFilter = (typeof RAFFLE_FILTERS)[number];

export interface Raffle {
  readonly id: string;
  readonly slug: string;
  readonly name: string;
  readonly summary: string;
  readonly description: string;
  readonly state: RaffleState;
  /** Decided by the server. The browser clock never enables anything. */
  readonly eligible: boolean;
  readonly opensAt: string;
  readonly closesAt: string;
  readonly drawAt: string;
  readonly price: string | null;
  /** Exact decimal and currency, for estimates. */
  readonly unitPrice: string;
  readonly currency: string;
  /** Published number of tickets. It says nothing about how many are left. */
  readonly capacity: number | null;
  readonly winnerMode: 'INTERNAL_DRAW' | 'EXTERNAL_RESULT';
  readonly images: readonly ContentImage[];
  readonly streamUrl: string | null;
  readonly seo: SeoFields;
}

export interface RafflePage {
  readonly items: readonly Raffle[];
  readonly hasNext: boolean;
}

export interface Prize {
  readonly id: string;
  readonly position: number;
  readonly name: string;
  readonly description: string;
  readonly deliveryConditions: string;
  readonly referenceValue: string | null;
  readonly images: readonly ContentImage[];
}

export interface RaffleTerms {
  /** Exact version the buyer accepts. */
  readonly id: string;
  readonly title: string;
  readonly version: number;
  readonly publishedOn: string | null;
  readonly sections: readonly { readonly heading: string; readonly body: string }[];
}

/** Winning numbers only: the public results carry no participant data. */
export interface RaffleResult {
  readonly prize: number;
  readonly ticket: string;
  readonly drawnOn: string | null;
}
