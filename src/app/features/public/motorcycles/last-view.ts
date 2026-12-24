import { Injectable } from '@angular/core';

/** Filters and page of the last list seen, so the way back from a motorcycle keeps them. */
@Injectable({ providedIn: 'root' })
export class LastShowroomView {
  params: Record<string, string> = {};
}
