import { Routes } from '@angular/router';
import { permissionGuard } from '../../core/auth/permission.guard';
import { AppPermissions } from '../../core/auth/permissions';

export const studentsRoutes: Routes = [
  {
    path: 'profile',
    canActivate: [permissionGuard],
    data: { permission: AppPermissions.studentProfilesView },
    loadComponent: () =>
      import('./pages/profile/student-profile.component').then((m) => m.StudentProfileComponent),
  },
  {
    path: ':studentId/profile',
    canActivate: [permissionGuard],
    data: { permission: AppPermissions.studentProfilesView },
    loadComponent: () =>
      import('./pages/profile/student-profile.component').then((m) => m.StudentProfileComponent),
  },
];
