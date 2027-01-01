/**
 * Counts written the way an Arabic page says them: the word that agrees with the number, and
 * Latin digits.
 *
 * 1 -> "طالب واحد", 2 -> "طالبين", 3-10 -> "3 طلاب", 11+ -> "18 طالب".
 *
 * The app's copy is Egyptian colloquial, so the plural forms are the ones people actually say
 * (دقايق، ساعات، أيام، سكاشن) rather than the formal ones.
 *
 * The digits are Latin by the owner's decision (28 Dec 2026): the wording stays Arabic, the
 * numerals do not. `toDigits` is the one place a count becomes text, so the choice lives here.
 */
export function toDigits(value: number | string): string {
  return String(value);
}

export interface ArabicForms {
  /** One of the thing, without the number: "طالب". */
  one: string;
  /** The dual, which already carries the two: "طالبين". */
  two: string;
  /** Three to ten: "طلاب". */
  few: string;
  /** Eleven and up returns to the singular: "طالب". */
  many: string;
}

export function arabicCount(count: number, forms: ArabicForms): string {
  if (count === 1) return `${forms.one} واحد`;
  if (count === 2) return forms.two;
  if (count >= 3 && count <= 10) return `${toDigits(count)} ${forms.few}`;

  return `${toDigits(count)} ${forms.many}`;
}

/** The forms the app uses most, so the wording stays the same wherever a count appears. */
export const AR_STUDENTS: ArabicForms = { one: 'طالب', two: 'طالبين', few: 'طلاب', many: 'طالب' };
export const AR_SESSIONS: ArabicForms = { one: 'جلسة', two: 'جلستين', few: 'جلسات', many: 'جلسة' };
export const AR_WEEKS: ArabicForms = { one: 'أسبوع', two: 'أسبوعين', few: 'أسابيع', many: 'أسبوع' };
export const AR_COURSES: ArabicForms = { one: 'مقرر', two: 'مقررين', few: 'مقررات', many: 'مقرر' };
export const AR_SECTIONS: ArabicForms = { one: 'سكشن', two: 'سكشنين', few: 'سكاشن', many: 'سكشن' };
export const AR_DAYS: ArabicForms = { one: 'يوم', two: 'يومين', few: 'أيام', many: 'يوم' };
export const AR_HOURS: ArabicForms = { one: 'ساعة', two: 'ساعتين', few: 'ساعات', many: 'ساعة' };
export const AR_MINUTES: ArabicForms = { one: 'دقيقة', two: 'دقيقتين', few: 'دقايق', many: 'دقيقة' };
