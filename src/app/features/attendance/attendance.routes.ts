import { inject } from '@angular/core';
import { CanDeactivateFn, Routes } from '@angular/router';
import { TranslateService } from '@ngx-translate/core';
import { permissionGuard } from '../../core/auth/permission.guard';
import { AppPermissions } from '../../core/auth/permissions';

/**
 * The sheet is a draft, so leaving silently would drop a session's marking. The route asks
 * the component; the browser confirm is the one dialog that works before navigation has been
 * decided (an in-page modal cannot hold a navigation that is already underway).
 *
 * The component is read structurally to keep the take page lazy.
 */
const leaveWithUnsavedMarks: CanDeactivateFn<{ hasUnsavedChanges(): boolean }> = (component) =>
  !component.hasUnsavedChanges() ||
  window.confirm(inject(TranslateService).instant('attendance.unsavedLeave'));

export const attendanceRoutes: Routes = [
  {
    // The bare path has no sheet of its own, and an account that teaches nothing has no session
    // to open: send it to the absence watch, which scopes itself (faculty-wide for an admin,
    // their own sections for a TA) instead of drawing an empty main under the header.
    path: '',
    pathMatch: 'full',
    redirectTo: 'watch',
  },
  {
    // Before ':sessionId', or "watch" would be read as a session id.
    path: 'watch',
    canActivate: [permissionGuard],
    data: { permission: AppPermissions.attendanceView },
    loadComponent: () =>
      import('./pages/watch/absence-watch.component').then((m) => m.AbsenceWatchComponent),
  },
  {
    path: ':sessionId',
    canActivate: [permissionGuard],
    canDeactivate: [leaveWithUnsavedMarks],
    data: { permission: AppPermissions.attendanceView },
    loadComponent: () =>
      import('./pages/take/attendance-take.component').then((m) => m.AttendanceTakeComponent),
  },
];
