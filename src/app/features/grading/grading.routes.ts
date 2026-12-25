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
    path: 'items/:itemId',
    canActivate: [permissionGuard],
    data: { permission: AppPermissions.gradesUpdate },
    loadComponent: () =>
      import('./pages/item-entry/item-entry.component').then((m) => m.ItemEntryComponent),
  },
  {
    // No guard on the way in: the page asks the API and shows its refusal sentence when the
    // answer is 403, which is a better answer than a silent bounce to the dashboard. The nav
    // entry stays hidden behind the stronger permission, so it is still not advertised.
    path: 'audit',
    canActivate: [permissionGuard],
    data: { permission: AppPermissions.gradesView },
    loadComponent: () =>
      import('./pages/audit/grade-audit.component').then((m) => m.GradeAuditComponent),
  },
  {
    path: '',
    canActivate: [permissionGuard],
    data: { permission: AppPermissions.gradesView },
    loadComponent: () =>
      import('./pages/gradebook/gradebook.component').then((m) => m.GradebookComponent),
  },
];
