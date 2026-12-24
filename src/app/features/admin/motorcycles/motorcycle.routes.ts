import { inject, Injector } from '@angular/core';
import { Routes } from '@angular/router';
import { useInjector } from '../products/catalog-refs';
import { resourceRoutes } from '../shared/resource-routes';
import { modelResource, motorcycleResource } from './motorcycle.resources';

export const MOTORCYCLE_ROUTES: Routes = [
  {
    path: '',
    canActivate: [() => (useInjector(inject(Injector)), true)],
    children: [
      resourceRoutes('publicaciones', motorcycleResource),
      resourceRoutes('modelos', modelResource),
    ],
  },
];
