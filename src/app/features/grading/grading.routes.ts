import { Routes } from '@angular/router';
import { permissionGuard } from '../../core/auth/permission.guard';
import { AppPermissions } from '../../core/auth/permissions';

export const gradingRoutes: Routes = [
  {
    path: 'items',
    canActivate: [permissionGuard],
    data: { permission: AppPermissions.itemsView },
    loadComponent: () =>
      import('./pages/assessments/assessments-list.component').then((m) => m.AssessmentsListComponent),
  },
  {
    path: '',
    canActivate: [permissionGuard],
    data: { permission: AppPermissions.gradesView },
    loadComponent: () =>
      import('./pages/gradebook/gradebook.component').then((m) => m.GradebookComponent),
  },
];
