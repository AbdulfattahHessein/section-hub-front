import { inject } from '@angular/core';
import { CanActivateFn, RedirectCommand, Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { AuthStore } from './auth.store';
import { Area, areaOf } from './user-area';

/**
 * The signed-in account's area, waiting for the session probe when the guard runs before it has
 * finished. Deciding from a store that is still empty reads as "student" and sends a TA to the
 * student pages; the guard must not guess.
 */
async function currentArea(store: AuthStore): Promise<Area | null> {
  if (!store.initialized()) {
    await firstValueFrom(store.init());
  }
  const user = store.user();
  return user ? areaOf(user) : null;
}

/**
 * Where a student's copy of a page the administrator owns lives. The student area only carries
 * the student's own screens, so the few addresses that differ are mapped here.
 */
function studentTarget(url: string): string {
  const path = url.split(/[?#]/)[0];
  if (path === '/' || path === '') return '/student';
  if (path.startsWith('/grading')) return '/student/grades';
  if (path.startsWith('/curriculum')) return '/student/content';
  if (path.startsWith('/sections/schedule') || path.startsWith('/sections/timetable'))
    return '/student/timetable';
  if (path.startsWith('/my-section/')) return path.replace('/my-section/', '/student/section/');
  if (path.startsWith('/notifications')) return '/student/notifications';
  if (path.startsWith('/swaps')) return `/student${path}`;
  return '/student';
}

/**
 * Where a staff account's copy of a student page lives. The staff area keeps the teaching
 * screens under their own names, so the student's few addresses are mapped onto them.
 */
function staffTarget(url: string): string {
  const path = url.split(/[?#]/)[0];
  if (path === '/' || path === '') return '/staff';
  if (path.startsWith('/grades')) return '/staff/grading';
  if (path.startsWith('/content')) return '/staff/curriculum';
  if (path.startsWith('/timetable')) return '/staff/sections/timetable';
  if (path.startsWith('/section/')) return path.replace('/section/', '/staff/sections/');
  if (path.startsWith('/notifications')) return '/staff/notifications';
  if (path.startsWith('/swaps')) return `/staff${path}`;
  return '/staff';
}

/**
 * The administrator's routes. A staff account or a student that lands on one is sent to its own
 * copy instead of being refused: the address may be a bookmark, a notification link or an old
 * hand-written URL, and the person still wants the page they asked for.
 */
export const adminAreaGuard: CanActivateFn = async (_route, state) => {
  const store = inject(AuthStore);
  const router = inject(Router);
  const area = await currentArea(store);
  // No session yet: the auth guard owns that case and sends the visitor to the login page.
  if (!area || area === 'admin') return true;
  const path = state.url.split(/[?#]/)[0];
  if (area === 'staff') return new RedirectCommand(router.parseUrl(`/staff${path === '/' ? '' : path}`));
  return new RedirectCommand(router.parseUrl(studentTarget(state.url)));
};

/** The staff routes. A student never sees them; an administrator may, because his is a superset. */
export const staffAreaGuard: CanActivateFn = async (_route, state) => {
  const store = inject(AuthStore);
  const router = inject(Router);
  const area = await currentArea(store);
  if (!area || area === 'staff' || area === 'admin') return true;
  return new RedirectCommand(router.parseUrl(studentTarget(state.url.replace(/^\/staff/, '') || '/')));
};

/** The student routes. Staff and administrators are sent back to their own areas. */
export const studentAreaGuard: CanActivateFn = async (_route, state) => {
  const store = inject(AuthStore);
  const router = inject(Router);
  const area = await currentArea(store);
  if (!area || area === 'student') return true;
  const path = state.url.replace(/^\/student/, '');
  if (area === 'admin') return new RedirectCommand(router.parseUrl(path || '/'));
  return new RedirectCommand(router.parseUrl(staffTarget(path || '/')));
};
