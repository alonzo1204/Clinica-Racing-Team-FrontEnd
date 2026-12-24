import { computed, inject, Injectable } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { ContentApi } from '@api/content.api';

/** Published business data, shared by the public layout and its pages. */
@Injectable({ providedIn: 'root' })
export class BusinessInfoStore {
  private readonly api = inject(ContentApi);
  readonly resource = rxResource({ stream: () => this.api.info() });
  readonly info = computed(() => (this.resource.hasValue() ? this.resource.value() : null));
}
