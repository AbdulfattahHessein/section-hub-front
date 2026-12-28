import { Pipe, inject } from '@angular/core';
import { LanguageService } from '../../core/i18n/language.service';
import { AR_LOCALE, localeFor } from '../utils/format-locale';

/**
 * Formats ISO dates with Intl using the active UI language
 * (ar-EG in Arabic, en-US in English) instead of Angular's
 * DatePipe, which is locked to the build-time LOCALE_ID.
 */
@Pipe({ name: 'localDate', pure: false })
export class LocalizedDatePipe {
  private readonly lang = inject(LanguageService);

  transform(value: string | null | undefined) {
    if (!value) return '—';
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return value;
    const locale = localeFor(this.lang.lang());
    return new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(d);
  }
}
