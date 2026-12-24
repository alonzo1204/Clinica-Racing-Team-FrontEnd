import { Routes } from '@angular/router';
import { permissionGuard } from '@core/auth/guards';
import { Resource } from './resource';
import { unsavedChangesGuard } from './unsaved-changes.guard';

const editor = () => import('./resource-editor').then((m) => m.ResourceEditor);

/** List, create and edit of a resource, each protected by its real permissions. */
export function resourceRoutes(path: string, resource: Resource): Routes[number] {
  const title = `${resource.title} · CRT`;
  const access = permissionGuard(...resource.read);
  if (resource.singleton) {
    return {
      path,
      title,
      data: { resource },
      canActivate: [access],
      canDeactivate: [unsavedChangesGuard],
      loadComponent: editor,
    };
  }
  return {
    path,
    title,
    data: { resource },
    canActivate: [access],
    children: [
      {
        path: '',
        loadComponent: () => import('./resource-list').then((m) => m.ResourceList),
      },
      {
        path: 'nuevo',
        canActivate: [permissionGuard(resource.manage)],
        canDeactivate: [unsavedChangesGuard],
        loadComponent: editor,
      },
      { path: ':id', canDeactivate: [unsavedChangesGuard], loadComponent: editor },
    ],
  };
}
