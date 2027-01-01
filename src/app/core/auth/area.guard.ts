import { inject } from '@angular/core';
import { CanActivateFn, RedirectCommand, Router, Routes } from '@angular/router';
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

/** The first segment of an address: "roles" for "/roles?x=1". */
export function firstSegment(path: string): string {
  const clean = path.split(/[?#]/)[0];
  return clean.split('/').filter(Boolean)[0] ?? '';
}

/**
 * Whether the account's own area declares a page at this address's first segment.
 *
 * Read from the router's own configuration instead of a second list that would drift: the area
 * route's children are exactly the pages it has. A lazy child is still declared here by its
 * path, so this needs no module loading.
 */
export function areaHasPage(config: Routes, area: Area, segment: string): boolean {
  if (!segment) return true;
  const areaRoute = config.find((route) => route.path === (area === 'admin' ? '' : area));
  if (!areaRoute?.children) return true;
  return areaRoute.children.some((child) => child.path === segment);
}

/**
 * Where an administrator's copy of a student page lives. The administrator's addresses are the
 * ones the application always had, so a student link he follows has to be mapped onto them: the
 * student's names are not the administrator's names.
 */
function adminTarget(url: string): string {
  const path = url.split(/[?#]/)[0];
  if (path === '/' || path === '') return '/';
  if (path.startsWith('/grades')) return '/grading';
  if (path.startsWith('/content')) return '/curriculum';
  if (path.startsWith('/timetable')) return '/sections/schedule';
  if (path.startsWith('/section/')) return path.replace('/section/', '/sections/');
  if (path.startsWith('/notifications')) return '/notifications';
  if (path.startsWith('/swaps')) return path;
  return '/';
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
  if (area === 'staff') {
    // A page the staff area does not have at all — the administrator's screens are the common
    // case — is a permission answer, not a wrong address: "no access" says which it is, while
    // "/staff/roles" would land on the 404 page and read as a broken link.
    if (!areaHasPage(router.config, 'staff', firstSegment(path)))
      return new RedirectCommand(router.parseUrl('/staff/no-access'));
    return new RedirectCommand(router.parseUrl(`/staff${path === '/' ? '' : path}`));
  }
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
  if (area === 'admin') return new RedirectCommand(router.parseUrl(adminTarget(path || '/')));
  return new RedirectCommand(router.parseUrl(staffTarget(path || '/')));
};
