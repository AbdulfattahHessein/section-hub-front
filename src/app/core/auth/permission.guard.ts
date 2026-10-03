import { inject } from '@angular/core';
import { CanActivateFn, RedirectCommand, Router } from '@angular/router';
import { AuthStore } from './auth.store';
import { AppPermission } from './permissions';

/**
 * Blocks navigation when the user lacks `route.data.permission`.
 * Use on feature routes: data: { permission: AppPermissions.xView }.
 */
export const permissionGuard: CanActivateFn = (route) => {
  const store = inject(AuthStore);
  const router = inject(Router);
  const required = route.data['permission'] as AppPermission | undefined;
  if (!required || store.has(required)) return true;
  return new RedirectCommand(router.parseUrl('/'));
};
