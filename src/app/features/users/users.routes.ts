import { Routes } from '@angular/router';
import { permissionGuard } from '../../core/auth/permission.guard';
import { AppPermissions } from '../../core/auth/permissions';

export const usersRoutes: Routes = [
  {
    path: '',
    canActivate: [permissionGuard],
    data: { permission: AppPermissions.usersView },
    loadComponent: () =>
      import('./pages/users/users-list.component').then((m) => m.UsersListComponent),
  },
];
