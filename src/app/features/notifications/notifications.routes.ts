import { Routes } from '@angular/router';
import { permissionGuard } from '../../core/auth/permission.guard';
import { AppPermissions } from '../../core/auth/permissions';

export const notificationsRoutes: Routes = [
  {
    path: '',
    canActivate: [permissionGuard],
    data: { permission: AppPermissions.notificationsView },
    loadComponent: () =>
      import('./pages/list/notifications-list.component').then((m) => m.NotificationsListComponent),
  },
];
