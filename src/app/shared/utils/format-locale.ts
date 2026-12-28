/**
 * The locale the site formats numbers and dates with.
 *
 * The owner's decision (28 Dec 2026) is Latin numerals on every page, so Arabic pages keep the
 * Arabic text and the day-first order but take their digits from the Latin set:
 * `ar-EG-u-nu-latn` is ar-EG with the numbering system switched to latn. Nothing else about the
 * Arabic formatting changes.
 */
export const AR_LOCALE = 'ar-EG-u-nu-latn';
export const EN_LOCALE = 'en-US';

export function localeFor(lang: string | null | undefined): string {
  return lang === 'ar' ? AR_LOCALE : EN_LOCALE;
}
