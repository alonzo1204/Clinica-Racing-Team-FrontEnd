import { Injectable } from '@angular/core';

/** Filters and page of the last list seen, so the way back from a product keeps them. */
@Injectable({ providedIn: 'root' })
export class LastCatalogView {
  params: Record<string, string> = {};
}
