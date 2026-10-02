import { inject } from '@angular/core';
import { CanActivateFn, RedirectCommand, Router } from '@angular/router';
import { AuthStore } from './auth.store';

// Cookie-based auth: store.init() calls GET /api/auth/me with credentials.
// Guard waits for init in app bootstrap; here just check sync state.
export const authGuard: CanActivateFn = () => {
  const store = inject(AuthStore);
  const router = inject(Router);
  if (!store.initialized()) store.init();
  if (store.isLoggedIn()) return true;
  // If still loading, allow navigation to shell and let it redirect after me() resolves.
  // Simple sync check keeps guard predictable; shell handles the async redirect.
  if (!store.initialized()) return true;
  return new RedirectCommand(router.parseUrl('/login'));
};

export const guestGuard: CanActivateFn = () => {
  const store = inject(AuthStore);
  const router = inject(Router);
  if (!store.initialized()) store.init();
  if (store.isLoggedIn()) return new RedirectCommand(router.parseUrl('/'));
  return true;
};
