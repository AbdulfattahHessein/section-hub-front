import { HttpErrorResponse } from '@angular/common/http';

/** Backend error shapes: domain errors {message}, 422 {message, errors:{field:[msgs]}}. */
export function extractApiErrorMessage(err: unknown, fallbackKey = 'common.error') {
  if (err instanceof HttpErrorResponse) {
    const body = err.error as { message?: string; errors?: Record<string, string[]> } | undefined;
    if (body?.errors && typeof body.errors === 'object') {
      const first = Object.values(body.errors).flat()[0];
      if (first) return first;
    }
    // Throttling and outages answer in infrastructure English ("too many
    // requests, please slow down"), which is not an explanation of the user's
    // action — surface our own translated copy instead. Domain errors are 4xx
    // and keep their server message.
    // "Forbidden" is the server's word, not an explanation. A screen that asks for something the
    // account may not have gets our own sentence instead of the raw English.
    if (err.status === 403) return 'common.forbidden';
    if (err.status === 429) return 'common.tooManyRequests';
    if (err.status >= 500) return 'common.serverError';
    if (body?.message) return body.message;
    if (err.status === 0) return 'common.networkError';
  }
  return fallbackKey;
}
