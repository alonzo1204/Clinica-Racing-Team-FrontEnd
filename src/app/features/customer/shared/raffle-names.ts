import { inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { catchError, map, of } from 'rxjs';
import { RaffleApi } from '@api/raffle.api';
import { Raffle } from '@api/raffle.models';

/**
 * Purchases carry only the raffle id. One public list gives names and links; a raffle that is no
 * longer in it keeps a generic label, and the purchase detail has the authoritative name.
 */
export function publicRaffles() {
  const api = inject(RaffleApi);
  const resource = rxResource({
    stream: () =>
      api.list({ pageSize: 50 }).pipe(
        map((page) => page.items),
        catchError(() => of<readonly Raffle[]>([])),
      ),
  });
  const all = () => (resource.hasValue() ? resource.value() : []);
  return { all, find: (id: string) => all().find((raffle) => raffle.id === id) };
}
