import { Routes } from '@angular/router';
import { authGuard, guestGuard } from './core/auth/auth.guard';
import { adminAreaGuard, staffAreaGuard, studentAreaGuard } from './core/auth/area.guard';
import { adminArea, provideArea, staffArea, studentArea } from './core/layout/area-config';

/**
 * The application is split into three areas, each with its own routes and its own shell menu:
 * /student for a student's own study, /staff for the TA and the doctor who teach the sections,
 * and everything else for the administrator. A page belongs to one area; none of them decides
 * what to show by asking which role is signed in.
 *
 * The administrator's addresses are the ones the application always had, so old links keep
 * working: an account that is not an administrator is redirected to its own copy by the area
 * guard instead of being refused.
 */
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
    // The address the student pages used before the split. Kept as a redirect so a saved link
    // still lands on the student's own section page.
    path: 'my-section/:id',
    redirectTo: (route) => `/student/section/${route.params['id']}`,
  },
  // ===================== Student area =====================
  {
    path: 'student',
    // Lazy like every area: the shell (panel menu, SignalR live notifications, ...) stays out
    // of the bundle the login page ships with.
    loadComponent: () =>
      import('./core/layout/main-layout.component').then((m) => m.MainLayoutComponent),
    canActivate: [authGuard, studentAreaGuard],
    providers: [provideArea(studentArea)],
    children: [
      {
        path: '',
        pathMatch: 'full',
        loadComponent: () =>
          import('./features/student/pages/home/student-home.component').then(
            (m) => m.StudentHomeComponent,
          ),
      },
      {
        path: 'timetable',
        loadComponent: () =>
          import('./features/student/pages/timetable/student-timetable.component').then(
            (m) => m.StudentTimetableComponent,
          ),
      },
      {
        path: 'content',
        loadComponent: () =>
          import('./features/student/pages/content/student-content.component').then(
            (m) => m.StudentContentComponent,
          ),
      },
      {
        path: 'grades',
        loadComponent: () =>
          import('./features/student/pages/grades/student-grades.component').then(
            (m) => m.StudentGradesComponent,
          ),
      },
      {
        // One section as the student sitting in it sees it. The endpoint behind it returns only
        // the caller's own data, so there is no staff tool to keep out of the page.
        path: 'section/:id',
        loadComponent: () =>
          import('./features/sections/pages/my-section/my-section.component').then(
            (m) => m.MySectionComponent,
          ),
      },
      {
        path: 'notifications',
        loadChildren: () =>
          import('./features/notifications/notifications.routes').then((m) => m.notificationsRoutes),
      },
      {
        path: 'swaps',
        loadChildren: () =>
          import('./features/swaps/swaps.routes').then((m) => m.swapsRoutes),
      },
      {
        path: '**',
        loadComponent: () =>
          import('./features/not-found/not-found.component').then((m) => m.NotFoundComponent),
      },
    ],
  },
  // ===================== Staff area =====================
  {
    path: 'staff',
    loadComponent: () =>
      import('./core/layout/main-layout.component').then((m) => m.MainLayoutComponent),
    canActivate: [authGuard, staffAreaGuard],
    providers: [provideArea(staffArea)],
    children: [
      {
        path: '',
        pathMatch: 'full',
        loadComponent: () =>
          import('./features/staff/pages/home/staff-home.component').then(
            (m) => m.StaffHomeComponent,
          ),
      },
      {
        path: 'academic',
        loadChildren: () =>
          import('./features/academic/academic.routes').then((m) => m.academicRoutes),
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
        path: 'students',
        loadChildren: () =>
          import('./features/students/students.routes').then((m) => m.studentsRoutes),
      },
      {
        path: 'notifications',
        loadChildren: () =>
          import('./features/notifications/notifications.routes').then((m) => m.notificationsRoutes),
      },
      {
        path: 'no-access',
        loadComponent: () =>
          import('./features/no-access/no-access.component').then((m) => m.NoAccessComponent),
      },
      {
        path: '**',
        loadComponent: () =>
          import('./features/not-found/not-found.component').then((m) => m.NotFoundComponent),
      },
    ],
  },
  // ===================== Administrator area =====================
  {
    path: '',
    loadComponent: () =>
      import('./core/layout/main-layout.component').then((m) => m.MainLayoutComponent),
    canActivate: [authGuard, adminAreaGuard],
    providers: [provideArea(adminArea)],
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
];
