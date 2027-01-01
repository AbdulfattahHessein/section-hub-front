import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { TranslateService } from '@ngx-translate/core';
import { HotToastService } from '@ngxpert/hot-toast';
import { catchError, of, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { extractApiErrorMessage } from '../api/api-error';
import { RequestNoticeStore } from './request-notice.store';
import { SILENT_ERROR } from './silent-error';

/**
 * Global backend-error toasts (API calls only).
 * - Non-API requests (i18n assets, …) bypass it entirely — this also avoids
 *   a circular dependency when TranslateService loads its own files.
 * - 401 is skipped (auth flow owns it: redirect + inline login message).
 * - 429 and 503 go to the shell's notice instead of a toast: they are worth another try, and a
 *   toast has nowhere to put the button. The sentence is the same one the toast would show.
 * - Everything else shows a translated toast AND rethrows,
 *   so pages keep their inline handling (alerts keep retry buttons).
 */
export const toastInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith(environment.apiBaseUrl)) return next(req);
  // A screen that renders the message itself asks for silence, so it is not said twice.
  if (req.context.get(SILENT_ERROR)) return next(req);
  const toast = inject(HotToastService);
  const translate = inject(TranslateService);
  const notices = inject(RequestNoticeStore);
  return next(req).pipe(
    catchError((err: unknown) => {
      if (err instanceof HttpErrorResponse && (err.status === 429 || err.status === 503)) {
        notices.show(
          err.status === 429 ? 'common.tooManyRequests' : 'common.serverError',
        );
        return throwError(() => err);
      }
      if (err instanceof HttpErrorResponse && err.status !== 401) {
        const key = extractApiErrorMessage(err);
        // Same id collapses simultaneous duplicates into one toast. get() rather
        // than instant() so a failure that lands during boot — before the i18n
        // files have loaded — still shows the message instead of the raw key.
        (key.startsWith('common.') ? translate.get(key) : of(key)).subscribe((text) =>
          toast.error(text, { id: key }),
        );
      }
      return throwError(() => err);
    }),
  );
};
