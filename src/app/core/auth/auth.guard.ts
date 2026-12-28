import { inject } from '@angular/core';
import { CanActivateFn, NavigationEnd, RedirectCommand, Router } from '@angular/router';
import { filter, firstValueFrom, take } from 'rxjs';
import { AuthStore } from './auth.store';
import { TermOverviewService } from '../../features/dashboard/services/term-overview.service';

// Cookie-based auth. The /me probe no longer blocks bootstrap (that stalled
// first paint on every visit, logged-out ones included): the guarded route
// awaits the probe itself, and the login page renders immediately — if the
// probe then finds a live session, the guest guard redirects away from it.
async function ensureInitialized(store: AuthStore): Promise<void> {
  if (!store.initialized()) {
    await firstValueFrom(store.init());
  }
}

export const authGuard: CanActivateFn = async (_route, state) => {
  const store = inject(AuthStore);
  const router = inject(Router);

  // The dashboard's own reads are cookie-authenticated: they need no answer from /api/auth/me,
  // which on a cold app pool is the slowest call of the visit. Starting them here means they run
  // beside the probe instead of queueing behind it, so the tiles are filled when the page mounts.
  if (state.url === '/') inject(TermOverviewService).warm();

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
