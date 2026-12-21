import { Routes } from '@angular/router';
import { permissionGuard } from '../../core/auth/permission.guard';
import { AppPermissions } from '../../core/auth/permissions';

export const settingsRoutes: Routes = [
  {
    path: '',
    canActivate: [permissionGuard],
    data: { permission: AppPermissions.attendanceSettings },
    loadComponent: () =>
      import('./pages/attendance-settings/attendance-settings.component').then(
        (m) => m.AttendanceSettingsComponent,
      ),
  },
];
