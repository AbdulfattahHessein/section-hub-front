import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, switchMap, throwError } from 'rxjs';
import { AuthService } from '../auth/auth.service';

/**
 * Cookie-based auth (HttpOnly access + rotating refresh).
 *
 * A 401 on a normal API call is retried once after a silent refresh; the refresh
 * itself is single-flight (see AuthService), so a page that fires several requests
 * at once rotates the token once. The auth endpoints are exempt: a 401 there is a
 * real answer (bad credentials, dead session), not something to retry.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const router = inject(Router);
  const auth = inject(AuthService);

  const authed = req.clone({ withCredentials: true });
  const isAuthEndpoint = /\/api\/auth\//.test(req.url);

  // The QR check-in page is reached by a scan, often while signed out. It asks for the
  // sign-in itself and keeps the scan, so a redirect here would throw the code away.
  const isCheckInPage = router.url.startsWith('/check-in/');

  return next(authed).pipe(
    catchError((err: HttpErrorResponse) => {
      if (err.status !== 401) return throwError(() => err);

      if (isAuthEndpoint) {
        if (!isCheckInPage && !router.url.startsWith('/login')) {
          router.navigateByUrl('/login');
        }
        return throwError(() => err);
      }

      return auth.refresh().pipe(
        switchMap(() => next(authed)),
        catchError((refreshError) => {
          if (!isCheckInPage) router.navigateByUrl('/login');
          return throwError(() => refreshError);
        }),
      );
    }),
  );
};
