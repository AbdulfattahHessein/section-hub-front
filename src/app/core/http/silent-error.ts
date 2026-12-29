import { HttpContextToken } from '@angular/common/http';

/**
 * Set on a request whose screen prints the failure itself.
 *
 * The global interceptor toasts every API error, which is right for a background save and wrong
 * for a page that already shows the same sentence in a box: the student reads it twice, once in
 * place and once sliding in from the corner.
 */
export const SILENT_ERROR = new HttpContextToken<boolean>(() => false);
