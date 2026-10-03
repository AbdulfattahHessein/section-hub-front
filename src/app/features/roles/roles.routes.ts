import { Routes } from '@angular/router';
import { permissionGuard } from '../../core/auth/permission.guard';
import { AppPermissions } from '../../core/auth/permissions';

export const rolesRoutes: Routes = [
  {
    path: 'permissions',
    canActivate: [permissionGuard],
    data: { permission: AppPermissions.permissionsView },
    loadComponent: () =>
      import('./pages/permissions/permissions-list.component').then(
        (m) => m.PermissionsListComponent,
      ),
  },
  {
    path: '',
    canActivate: [permissionGuard],
    data: { permission: AppPermissions.rolesView },
    loadComponent: () =>
      import('./pages/roles/roles-list.component').then((m) => m.RolesListComponent),
  },
];
