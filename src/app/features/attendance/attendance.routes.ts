import { Routes } from '@angular/router';
import { permissionGuard } from '../../core/auth/permission.guard';
import { AppPermissions } from '../../core/auth/permissions';

export const attendanceRoutes: Routes = [
  {
    path: ':sessionId',
    canActivate: [permissionGuard],
    data: { permission: AppPermissions.attendanceView },
    loadComponent: () =>
      import('./pages/take/attendance-take.component').then((m) => m.AttendanceTakeComponent),
  },
];
