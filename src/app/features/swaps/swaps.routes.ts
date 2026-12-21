import { Routes } from '@angular/router';
import { permissionGuard } from '../../core/auth/permission.guard';
import { AppPermissions } from '../../core/auth/permissions';

export const swapsRoutes: Routes = [
  {
    path: '',
    canActivate: [permissionGuard],
    data: { permission: AppPermissions.swapsView },
    loadComponent: () =>
      import('./pages/my-requests/my-requests.component').then((m) => m.MyRequestsComponent),
  },
  {
    path: 'proposals',
    canActivate: [permissionGuard],
    data: { permission: AppPermissions.swapsView },
    loadComponent: () =>
      import('./pages/my-proposals/my-proposals.component').then((m) => m.MyProposalsComponent),
  },
  {
    path: 'review',
    canActivate: [permissionGuard],
    data: { permission: AppPermissions.swapsViewAll },
    loadComponent: () =>
      import('./pages/review/review.component').then((m) => m.ReviewComponent),
  },
];
