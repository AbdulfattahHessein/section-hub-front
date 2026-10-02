import { inject } from '@angular/core';
import { CanActivateFn, RedirectCommand, Router } from '@angular/router';
import { AuthStore } from './auth.store';

// Cookie-based auth: provideAppInitializer calls GET /api/auth/me with credentials
// before app startup, so guards just check the sync state.
export const authGuard: CanActivateFn = () => {
  const store = inject(AuthStore);
  const router = inject(Router);
  if (store.isLoggedIn()) return true;
  if (!store.initialized()) return true;
  return new RedirectCommand(router.parseUrl('/login'));
};

export const guestGuard: CanActivateFn = () => {
  const store = inject(AuthStore);
  const router = inject(Router);
  if (store.isLoggedIn()) return new RedirectCommand(router.parseUrl('/'));
  return true;
};
