import { Routes } from '@angular/router';
import { permissionGuard } from '../../core/auth/permission.guard';
import { AppPermissions } from '../../core/auth/permissions';

export const venuesRoutes: Routes = [
  {
    path: '',
    canActivate: [permissionGuard],
    data: { permission: AppPermissions.venuesView },
    loadComponent: () =>
      import('./pages/venues/venues-list.component').then((m) => m.VenuesListComponent),
  },
];
