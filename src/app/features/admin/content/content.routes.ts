import { Routes } from '@angular/router';
import { resourceRoutes } from '../shared/resource-routes';
import { bannerResource, cmsResource, galleryResource, serviceResource } from './content.resources';

export const CONTENT_ROUTES: Routes = [
  resourceRoutes('secciones', cmsResource),
  resourceRoutes('banners', bannerResource),
  resourceRoutes('servicios', serviceResource),
  resourceRoutes('galeria', galleryResource),
];
