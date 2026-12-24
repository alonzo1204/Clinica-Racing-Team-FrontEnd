import { inject, Injectable } from '@angular/core';
import { map } from 'rxjs';
import { DefaultService } from './generated/core/api/default.service';

/** Anonymous endpoints. The interceptor sends neither tokens nor cookies here. */
@Injectable({ providedIn: 'root' })
export class PublicApi {
  private readonly api = inject(DefaultService);

  ready() {
    return this.api
      .healthReadyGet('body', false, { transferCache: false })
      .pipe(map(() => undefined));
  }
}
