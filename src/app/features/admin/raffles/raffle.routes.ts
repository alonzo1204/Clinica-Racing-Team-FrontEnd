import { Routes } from '@angular/router';
import { permissionGuard } from '@core/auth/guards';
import { resourceRoutes } from '../shared/resource-routes';
import { unsavedChangesGuard } from '../shared/unsaved-changes.guard';
import { raffleResource } from './raffle.resource';

const read = permissionGuard('event.read');

export const RAFFLE_ROUTES: Routes = [
  {
    path: ':id/premios',
    title: 'Premios · CRT',
    canActivate: [read],
    canDeactivate: [unsavedChangesGuard],
    loadComponent: () => import('./prizes').then((m) => m.RafflePrizes),
  },
  {
    path: ':id/bases',
    title: 'Bases del sorteo · CRT',
    canActivate: [read],
    canDeactivate: [unsavedChangesGuard],
    loadComponent: () => import('./terms').then((m) => m.RaffleTermsPage),
  },
  {
    path: ':id/estado',
    title: 'Estado y ganadores · CRT',
    canActivate: [read],
    loadComponent: () => import('./state').then((m) => m.RaffleStatePage),
  },
  {
    path: ':id/participacion',
    title: 'Participación · CRT',
    canActivate: [read],
    loadComponent: () => import('./participation').then((m) => m.RaffleParticipation),
  },
  resourceRoutes('', raffleResource),
];
