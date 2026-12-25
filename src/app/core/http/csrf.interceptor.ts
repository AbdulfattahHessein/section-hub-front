import { HttpInterceptorFn } from '@angular/common/http';

/**
 * Echoes the API's CSRF cookie back in a header on every state-changing request. The cookie is
 * readable on purpose; a page on another origin can make the browser send it, but it cannot
 * read it, so it cannot fill this header. Must run before the request leaves the app.
 */
export const csrfInterceptor: HttpInterceptorFn = (req, next) => {
  if (req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS') {
    return next(req);
  }

  const token = readCookie('XSRF-TOKEN');
  if (!token) {
    return next(req);
  }

  return next(req.clone({ setHeaders: { 'X-XSRF-TOKEN': token } }));
};

function readCookie(name: string): string | null {
  const prefix = `${name}=`;
  const entry = document.cookie.split(';').map((c) => c.trim()).find((c) => c.startsWith(prefix));
  return entry ? decodeURIComponent(entry.slice(prefix.length)) : null;
}
