import { Routes } from '@angular/router';
import { permissionGuard } from '../../core/auth/permission.guard';
import { AppPermissions } from '../../core/auth/permissions';

export const notificationsRoutes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    canActivate: [permissionGuard],
    data: { permission: AppPermissions.notificationsView },
    loadComponent: () =>
      import('./pages/list/notifications-list.component').then((m) => m.NotificationsListComponent),
  },
  {
    path: 'settings',
    canActivate: [permissionGuard],
    data: { permission: AppPermissions.notificationsView },
    loadComponent: () =>
      import('./pages/settings/notification-settings.component').then(
        (m) => m.NotificationSettingsComponent,
      ),
  },
];
