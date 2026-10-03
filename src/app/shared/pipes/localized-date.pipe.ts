import { Pipe, inject } from '@angular/core';
import { LanguageService } from '../../core/i18n/language.service';

/**
 * Formats ISO dates with Intl using the active UI language
 * (ar-EG in Arabic, en-US in English) instead of Angular's
 * DatePipe, which is locked to the build-time LOCALE_ID.
 */
@Pipe({ name: 'localDate', standalone: true, pure: false })
export class LocalizedDatePipe {
  private readonly lang = inject(LanguageService);

  transform(value: string | null | undefined): string {
    if (!value) return '—';
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return value;
    const locale = this.lang.lang() === 'ar' ? 'ar-EG' : 'en-US';
    return new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(d);
  }
}
