import { Routes } from '@angular/router';
import { permissionGuard } from '../../core/auth/permission.guard';
import { AppPermissions } from '../../core/auth/permissions';

export const sectionsRoutes: Routes = [
  {
    path: '',
    canActivate: [permissionGuard],
    data: { permission: AppPermissions.sectionsView },
    loadComponent: () =>
      import('./pages/sections/sections-list.component').then((m) => m.SectionsListComponent),
  },
  {
    path: 'calendar',
    canActivate: [permissionGuard],
    data: { permission: AppPermissions.calendarView },
    loadComponent: () =>
      import('./pages/calendar/calendar-list.component').then((m) => m.CalendarListComponent),
  },
  {
    path: 'schedule',
    canActivate: [permissionGuard],
    data: { permission: AppPermissions.sessionsView },
    loadComponent: () =>
      import('./pages/schedule/schedule-list.component').then((m) => m.ScheduleListComponent),
  },
  {
    path: ':id',
    canActivate: [permissionGuard],
    data: { permission: AppPermissions.sectionsView },
    loadComponent: () =>
      import('./pages/details/section-details.component').then((m) => m.SectionDetailsComponent),
  },
];
