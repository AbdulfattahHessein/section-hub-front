import { inject } from '@angular/core';
import { CanActivateFn, NavigationEnd, RedirectCommand, Router } from '@angular/router';
import { filter, firstValueFrom, take } from 'rxjs';
import { AuthStore } from './auth.store';
import { TermOverviewService } from '../../features/dashboard/services/term-overview.service';
import { areaOf } from './user-area';

// Cookie-based auth. The /me probe no longer blocks bootstrap (that stalled
// first paint on every visit, logged-out ones included): the guarded route
// awaits the probe itself, and the login page renders immediately — if the
// probe then finds a live session, the guest guard redirects away from it.
async function ensureInitialized(store: AuthStore): Promise<void> {
  if (!store.initialized()) {
    await firstValueFrom(store.init());
  }
}

// Deliberately awaited, and deliberately not "optimised" later: a page that mounts on a cached
// session and re-validates behind the guard would show a screen for a moment to someone whose
// session has just ended or whose permissions just changed. On this system a wrong permission is
// worse than a slow screen, so the guard waits for the probe. The cost is a fraction of a second
// on a warm pool; the slow-page work belongs in the loading panels, not here.
export const authGuard: CanActivateFn = async (_route, state) => {
  const store = inject(AuthStore);
  const router = inject(Router);

  // The admin dashboard's own reads are cookie-authenticated: they need no answer from
  // /api/auth/me, which on a cold app pool is the slowest call of the visit. Starting them here
  // means they run beside the probe instead of queueing behind it, so the tiles are filled when
  // the page mounts. Only an admin's home is that dashboard: a student or a TA landing on '/'
  // is about to be redirected to their own area, and warming the admin tiles for them would be
  // staff reads nobody asked for.
  const user = store.user();
  if (state.url === '/' && user && areaOf(user) === 'admin') {
    inject(TermOverviewService).warm();
  }

  await ensureInitialized(store);

  return store.isLoggedIn() ? true : new RedirectCommand(router.parseUrl('/login'));
};

export const guestGuard: CanActivateFn = () => {
  const store = inject(AuthStore);
  const router = inject(Router);

  if (!store.initialized()) {
    void (async () => {
      await firstValueFrom(store.init());
      if (!store.isLoggedIn()) return;

      // The probe can finish before this navigation has committed (router.url
      // still shows the previous location), so wait for the navigation to
      // settle before deciding whether we are sitting on /login.
      if (!router.url.startsWith('/login')) {
        await Promise.race([
          firstValueFrom(
            router.events.pipe(
              filter((event): event is NavigationEnd => event instanceof NavigationEnd),
              take(1),
            ),
          ).catch(() => undefined),
          new Promise((resolve) => setTimeout(resolve, 1000)),
        ]);
      }

      if (store.isLoggedIn() && router.url.startsWith('/login')) {
        void router.navigateByUrl('/');
      }
    })();
  }

  return store.isLoggedIn() ? new RedirectCommand(router.parseUrl('/')) : true;
};
