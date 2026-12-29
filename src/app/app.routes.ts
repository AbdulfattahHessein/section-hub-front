import { Routes } from '@angular/router';
import { authGuard, guestGuard } from './core/auth/auth.guard';

export const routes: Routes = [
  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/auth/login/login.component').then((m) => m.LoginComponent),
  },
  {
    // The page a QR opens. Outside the shell and outside the auth guard on purpose: a
    // student scanning on their phone is usually signed out, and a redirect to /login
    // would throw the code away before the page could keep it.
    path: 'check-in/:token',
    loadComponent: () =>
      import('./features/attendance/pages/check-in/check-in.component').then(
        (m) => m.CheckInComponent,
      ),
  },
  {
    path: '',
    // Lazy like every feature below: the shell (panel menu, SignalR live
    // notifications, ...) stays out of the bundle the login page ships with.
    loadComponent: () =>
      import('./core/layout/main-layout.component').then((m) => m.MainLayoutComponent),
    canActivate: [authGuard],
    children: [
      {
        path: '',
        pathMatch: 'full',
        loadComponent: () =>
          import('./features/dashboard/dashboard.component').then((m) => m.DashboardComponent),
      },
      {
        path: 'academic',
        loadChildren: () =>
          import('./features/academic/academic.routes').then((m) => m.academicRoutes),
      },
      {
        path: 'users',
        loadChildren: () =>
          import('./features/users/users.routes').then((m) => m.usersRoutes),
      },
      {
        path: 'venues',
        loadChildren: () =>
          import('./features/venues/venues.routes').then((m) => m.venuesRoutes),
      },
      {
        path: 'sections',
        loadChildren: () =>
          import('./features/sections/sections.routes').then((m) => m.sectionsRoutes),
      },
      {
        // The student's own section page. Outside the sections feature's permission guard on
        // purpose: a student has no sections:view, and this page carries no staff tools.
        path: 'my-section/:id',
        loadComponent: () =>
          import('./features/sections/pages/my-section/my-section.component').then(
            (m) => m.MySectionComponent,
          ),
      },
      {
        path: 'curriculum',
        loadChildren: () =>
          import('./features/curriculum/curriculum.routes').then((m) => m.curriculumRoutes),
      },
      {
        path: 'attendance',
        loadChildren: () =>
          import('./features/attendance/attendance.routes').then((m) => m.attendanceRoutes),
      },
      {
        path: 'grading',
        loadChildren: () =>
          import('./features/grading/grading.routes').then((m) => m.gradingRoutes),
      },
      {
        path: 'swaps',
        loadChildren: () =>
          import('./features/swaps/swaps.routes').then((m) => m.swapsRoutes),
      },
      {
        path: 'settings',
        loadChildren: () =>
          import('./features/settings/settings.routes').then((m) => m.settingsRoutes),
      },
      {
        path: 'notifications',
        loadChildren: () =>
          import('./features/notifications/notifications.routes').then((m) => m.notificationsRoutes),
      },
      {
        path: 'roles',
        loadChildren: () =>
          import('./features/roles/roles.routes').then((m) => m.rolesRoutes),
      },
      {
        path: 'students',
        loadChildren: () =>
          import('./features/students/students.routes').then((m) => m.studentsRoutes),
      },
      {
        // Where the permission guard sends a screen this account may not open. Inside the shell
        // and behind auth, but behind no permission of its own: the page that explains a refusal
        // must not itself be refused.
        path: 'no-access',
        loadComponent: () =>
          import('./features/no-access/no-access.component').then((m) => m.NoAccessComponent),
      },
      {
        // An address that matches nothing says so, instead of pretending to be the dashboard.
        path: '**',
        loadComponent: () =>
          import('./features/not-found/not-found.component').then((m) => m.NotFoundComponent),
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
