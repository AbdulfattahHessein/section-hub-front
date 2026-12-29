import { HttpErrorResponse } from '@angular/common/http';
import { Router } from '@angular/router';

/**
 * A screen that loads by id can be refused two ways: the route guard turns the navigation away, or
 * the API answers 403 for a row the account may not see. The second used to leave the page blank -
 * no message, no way back - which is the same silent dead end the guard used to give. Both now end
 * on /no-access, which says what happened.
 *
 * Returns true when it handled the error, so the caller can skip its own failure state.
 */
export function refuseIfForbidden(err: unknown, router: Router): boolean {
  if ((err as HttpErrorResponse | null)?.status !== 403) return false;
  void router.navigateByUrl('/no-access');
  return true;
}
