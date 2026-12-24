import { inject, Injector } from '@angular/core';
import { Routes } from '@angular/router';
import { useInjector } from '../products/catalog-refs';
import { resourceRoutes } from '../shared/resource-routes';
import { promotionResource } from './promotion.resource';

export const PROMOTION_ROUTES: Routes = [
  {
    path: '',
    canActivate: [() => (useInjector(inject(Injector)), true)],
    children: [resourceRoutes('', promotionResource)],
  },
];
