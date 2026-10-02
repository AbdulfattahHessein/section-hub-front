import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';

// Backend uses HttpOnly cookie (access_token) + CORS allowCredentials.
// withCredentials is set globally via provideHttpClient(withHttpTransferCacheOptions...)
// Actually set per-request here to guarantee cookies on every API call.
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const router = inject(Router);
  const authed = req.clone({ withCredentials: true });
  return next(authed).pipe(
    catchError((err: HttpErrorResponse) => {
      if (err.status === 401 && !router.url.startsWith('/login')) {
        router.navigateByUrl('/login');
      }
      return throwError(() => err);
    }),
  );
};
