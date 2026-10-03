import { Routes } from '@angular/router';
import { permissionGuard } from '../../core/auth/permission.guard';
import { AppPermissions } from '../../core/auth/permissions';

export const academicRoutes: Routes = [
  {
    path: 'years',
    canActivate: [permissionGuard],
    data: { permission: AppPermissions.yearsView },
    loadComponent: () =>
      import('./pages/years/years-list.component').then((m) => m.YearsListComponent),
  },
  {
    path: 'terms',
    canActivate: [permissionGuard],
    data: { permission: AppPermissions.termsView },
    loadComponent: () =>
      import('./pages/terms/terms-list.component').then((m) => m.TermsListComponent),
  },
  {
    path: 'courses',
    canActivate: [permissionGuard],
    data: { permission: AppPermissions.coursesView },
    loadComponent: () =>
      import('./pages/courses/courses-list.component').then((m) => m.CoursesListComponent),
  },
  {
    path: 'offerings',
    canActivate: [permissionGuard],
    data: { permission: AppPermissions.offeringsView },
    loadComponent: () =>
      import('./pages/offerings/offerings-list.component').then((m) => m.OfferingsListComponent),
  },
  { path: '', pathMatch: 'full', redirectTo: 'years' },
];
