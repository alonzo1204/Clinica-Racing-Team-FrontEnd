import { Observable } from 'rxjs';

export type PublishStatus = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';

/** A record as the admin endpoints return it: every entity is versioned for optimistic locking. */
export interface AdminRecord {
  id: string;
  version: number;
  status?: PublishStatus;
  archivedAt?: string | null;
  [field: string]: unknown;
}

export interface AdminQuery {
  page: number;
  pageSize: number;
  /** Extra filters; each adapter forwards only the ones its endpoint declares. */
  filters?: Readonly<Record<string, string>>;
}

export interface AdminPage {
  page: number;
  pageSize: number;
  items: AdminRecord[];
}

/** Operations an entity supports. A missing member means the backend does not offer it. */
export interface AdminEndpoint {
  list(query: AdminQuery): Observable<AdminPage>;
  get(id: string): Observable<AdminRecord>;
  create(body: object): Observable<AdminRecord>;
  update(id: string, body: object): Observable<AdminRecord>;
  archive(id: string, version: number): Observable<AdminRecord>;
  publish?(id: string, version: number): Observable<AdminRecord>;
  unpublish?(id: string, version: number): Observable<AdminRecord>;
}
