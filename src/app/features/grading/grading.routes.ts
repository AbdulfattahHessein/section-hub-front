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
    // The page itself answers the refusal: a student who reaches it by URL sees a sentence,
    // not an empty table. The nav entry stays hidden behind the stronger permission.
    path: 'audit',
    canActivate: [permissionGuard],
    data: { permission: AppPermissions.gradeAuditView },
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
