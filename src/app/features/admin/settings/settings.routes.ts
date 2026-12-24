import { Routes } from '@angular/router';
import { resourceRoutes } from '../shared/resource-routes';
import { settingsResource } from './settings.resource';

export const SETTINGS_ROUTES: Routes = [resourceRoutes('', settingsResource)];
