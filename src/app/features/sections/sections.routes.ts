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
    path: ':id',
    canActivate: [permissionGuard],
    data: { permission: AppPermissions.sectionsView },
    loadComponent: () =>
      import('./pages/details/section-details.component').then((m) => m.SectionDetailsComponent),
  },
];
