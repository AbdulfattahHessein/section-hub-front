import { Routes } from '@angular/router';
import { permissionGuard } from '../../core/auth/permission.guard';
import { AppPermissions } from '../../core/auth/permissions';

export const curriculumRoutes: Routes = [
  {
    path: '',
    canActivate: [permissionGuard],
    data: { permission: AppPermissions.weeksView },
    loadComponent: () =>
      import('./pages/curriculum/curriculum-list.component').then((m) => m.CurriculumListComponent),
  },
];
