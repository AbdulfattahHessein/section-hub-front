import { HttpErrorResponse } from '@angular/common/http';

/** Backend error shapes: domain errors {message}, 422 {message, errors:{field:[msgs]}}. */
export function extractApiErrorMessage(err: unknown, fallbackKey = 'common.error'): string {
  if (err instanceof HttpErrorResponse) {
    const body = err.error as { message?: string; errors?: Record<string, string[]> } | undefined;
    if (body?.errors && typeof body.errors === 'object') {
      const first = Object.values(body.errors).flat()[0];
      if (first) return first;
    }
    if (body?.message) return body.message;
    if (err.status === 0) return 'common.networkError';
  }
  return fallbackKey;
}
