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
    // Explicit day/month/year rather than dateStyle: the ar-EG "medium" pattern flips to
    // year-first once the numbering system is latn, and the site reads dates day-first.
    // The ar-EG pattern carries RLM marks between the parts; in an RTL line those marks split
    // the date into segments and bidi reordering puts the year first on screen (2026/12/12).
    // The digits are Latin, so the marks are not needed: strip them and the date reads day-first.
    return new Intl.DateTimeFormat(locale, {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    })
      .format(d)
      .replace(/[\u200e\u200f]/g, '');
  }
}
