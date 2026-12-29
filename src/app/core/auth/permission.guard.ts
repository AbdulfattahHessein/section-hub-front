import { inject } from '@angular/core';
import { CanActivateFn, RedirectCommand, Router } from '@angular/router';
import { AuthStore } from './auth.store';
import { AppPermission } from './permissions';

/**
 * Blocks navigation when the user lacks `route.data.permission`.
 * Use on feature routes: data: { permission: AppPermissions.xView }.
 *
 * The refusal is unchanged — no permission, no page. The person is sent to /no-access, which says
 * plainly that the account may not open it, instead of to the dashboard with no word of why.
 */
export const permissionGuard: CanActivateFn = (route) => {
  const store = inject(AuthStore);
  const router = inject(Router);
  const required = route.data['permission'] as AppPermission | undefined;
  if (!required || store.has(required)) return true;
  return new RedirectCommand(router.parseUrl('/no-access'));
};
