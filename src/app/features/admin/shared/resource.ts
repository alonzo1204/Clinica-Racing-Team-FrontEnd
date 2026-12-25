import { AdminEndpoint, AdminRecord } from '@api/admin/admin.models';
import { Field, FormValues, Option } from './form/fields';

export interface Column {
  label: string;
  value(record: AdminRecord): string;
  /** Shown with the status badge instead of as text. */
  status?: boolean;
}

export type Filter =
  | { key: string; label: string; kind: 'search' }
  | { key: string; label: string; kind: 'select'; options: readonly Option[] };

/** Everything the generic list and editor need to manage one backend entity. */
export interface Resource {
  /** Route of the list, e.g. `/admin/contenido/servicios`. */
  path: string;
  /** One record only: no list, create, publish or archive. */
  singleton?: boolean;
  title: string;
  singular: string;
  /** Any of these opens the list. */
  read: readonly string[];
  manage: string;
  /** Runs in an injection context. */
  endpoint(): AdminEndpoint;
  columns: readonly Column[];
  filters?: readonly Filter[];
  fields: readonly Field[];
  name(record: AdminRecord): string;
  /** Rules that span several fields, mirrored from the backend. */
  check?(body: FormValues): string | null;
  /** Shows how the public site will present the text and images. */
  preview?: boolean;
  archiveNote?: string;
  /** Fields the backend no longer accepts for this record: shown, disabled and not sent. */
  frozen?(record: AdminRecord): readonly string[];
  frozenNote?: string;
  /** Screens of the record beyond its own fields. */
  links?(record: AdminRecord): readonly { label: string; commands: string[] }[];
}
