import { Observable } from 'rxjs';
import { MediaPurpose } from '@api/admin/admin-media.api';

/** Values of the whole form, as typed by the user. */
export type FormValues = Record<string, unknown>;

export interface Option {
  value: string;
  label: string;
}

/** Choices read from the API a page at a time, so catalogs are never downloaded whole. */
export interface RefSource {
  /** Set when the endpoint accepts a text search. */
  search?: boolean;
  page(page: number, text: string): Observable<{ options: Option[]; more: boolean }>;
  byId(id: string): Observable<Option>;
}

export interface ImageSlot {
  value: string;
  label: string;
  /** Only one image of the record may use it. */
  single?: boolean;
  /** Gallery covers and additional photos must say which stage of the job they show. */
  staged?: boolean;
}

interface Base {
  key: string;
  label: string;
  hint?: string;
  required?: boolean;
  /** Sent as `null` when empty or hidden, instead of being left out. */
  nullable?: boolean;
  /** Part of the create body only; shown read only when editing. */
  createOnly?: boolean;
  visible?: (root: FormValues) => boolean;
}

export type Field = Base &
  (
    | { kind: 'text' | 'textarea'; max: number; pattern?: RegExp; patternHint?: string }
    | { kind: 'email' | 'phone' | 'url' | 'date' | 'datetime' | 'money' | 'checkbox' }
    | { kind: 'number'; min: number; max: number; integer?: boolean }
    /** `boolean` turns the chosen "true"/"false" into a boolean. */
    | { kind: 'select'; options: readonly Option[]; boolean?: boolean }
    /** One entry per line. */
    | { kind: 'tags'; max: number; maxLength: number; pattern?: RegExp }
    /** Several choices out of a fixed list. */
    | { kind: 'checks'; options: readonly Option[] }
    | { kind: 'ref'; source: RefSource }
    | { kind: 'media'; purpose: MediaPurpose }
    | { kind: 'images'; purposes: readonly MediaPurpose[]; slots: readonly ImageSlot[] }
    /** `keepEmpty` sends `{}`, which the API needs to clear a non nullable object. */
    | { kind: 'group'; fields: readonly Field[]; keepEmpty?: boolean }
    | { kind: 'list'; fields: readonly Field[]; max: number; itemLabel: string }
    /** Values defined by the chosen category, stored as a key/value object. */
    | {
        kind: 'attributes';
        dependsOn: string;
        definitions(categoryId: string): Observable<Field[]>;
      }
  );

export type FieldOf<K extends Field['kind']> = Extract<Field, { kind: K }>;

export const choices = (values: readonly (readonly [string, string])[]): Option[] =>
  values.map(([value, label]) => ({ value, label }));

export const YES_NO = choices([
  ['true', 'Sí'],
  ['false', 'No'],
]);
