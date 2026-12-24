import { inject, Injector } from '@angular/core';
import { Routes } from '@angular/router';
import { resourceRoutes } from '../shared/resource-routes';
import { useInjector } from './catalog-refs';
import {
  attributeResource,
  brandResource,
  categoryResource,
  productResource,
} from './product.resources';

export const PRODUCT_ROUTES: Routes = [
  {
    path: '',
    canActivate: [() => (useInjector(inject(Injector)), true)],
    children: [
      resourceRoutes('productos', productResource),
      resourceRoutes('marcas', brandResource),
      resourceRoutes('categorias', categoryResource),
      resourceRoutes('atributos', attributeResource),
    ],
  },
];
