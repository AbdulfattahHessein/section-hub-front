import { AR_LOCALE } from './format-locale';

/**
 * A date, a clock time, or both, printed as one left-to-right run.
 *
 * A bare date survives in an RTL line: the whole dd/MM/yyyy is one Latin-digit run, so it reads
 * left to right on its own. Add a time and it stops being one run — the space between them is
 * neutral, so the two halves are placed by the paragraph direction and "28/12 09:26" arrives on
 * screen as "2026/12/28 09:26" or worse. The fix is an isolate around the pair (LRI … PDI), the
 * same trick the term-weeks helper uses, and no RLM marks inside the date: those marks are what
 * split it in the first place.
 *
 * The year is dropped when it is the current one: every row of an audit written today carrying
 * "2026" is noise, and the reader already knows what year it is.
 */

/** Parse an ISO string or a Date; null when there is no date in it. */
function parse(iso: string | Date | null | undefined): Date | null {
  if (!iso) return null;
  const date = iso instanceof Date ? iso : new Date(iso);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** dd/MM, plus the year when it is not the current one. */
export function dayText(
  iso: string | Date | null | undefined,
  now: Date = new Date(),
  lang: string = 'ar'
): string {
  const date = parse(iso);
  if (!date) return typeof iso === 'string' ? iso : '';

  const sameYear = date.getFullYear() === now.getFullYear();
  const locale = lang === 'ar' ? AR_LOCALE : 'en-GB';
  return new Intl.DateTimeFormat(locale, {
    day: '2-digit',
    month: '2-digit',
    ...(sameYear ? {} : { year: 'numeric' }),
  })
    .format(date)
    // The Arabic pattern carries RLM marks between the parts; in an RTL line they split the date
    // into segments and bidi reordering puts the year first.
    .replace(/[\u200e\u200f]/g, '');
}

/** "09:26" — a 24-hour clock in Latin digits, the same clock everywhere in the product. */
export function clockTime(iso: string | Date | null | undefined): string {
  const date = parse(iso);
  if (!date) return '';
  return new Intl.DateTimeFormat('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date);
}

/** A date on its own, isolated so it keeps its day-first order in an Arabic line. */
export function dateOnly(
  iso: string | Date | null | undefined,
  now: Date = new Date(),
  lang: string = 'ar'
): string {
  const text = dayText(iso, now, lang);
  return text ? `\u2066${text}\u2069` : '';
}

/** The same value without the isolate, for a file or a value that is not laid out in a line. */
export function stampText(
  iso: string | Date | null | undefined,
  now: Date = new Date(),
  lang: string = 'ar'
): string {
  const date = parse(iso);
  if (!date) return typeof iso === 'string' ? iso : '';
  return `${dayText(date, now, lang)} ${clockTime(date)}`;
}

/** A date with a clock time on it, printed as one left-to-right run. */
export function stamp(
  iso: string | Date | null | undefined,
  now: Date = new Date(),
  lang: string = 'ar'
): string {
  const text = stampText(iso, now, lang);
  return text ? `\u2066${text}\u2069` : '';
}

/**
 * A notice's stamp: the clock alone while it is today, the date and clock once it is not.
 * "09:26" is enough for something that just arrived; yesterday's needs its day.
 */
export function recentStamp(
  iso: string | Date | null | undefined,
  now: Date = new Date(),
  lang: string = 'ar'
): string {
  const date = parse(iso);
  if (!date) return '';
  const sameDay =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();
  if (sameDay) return `\u2066${clockTime(date)}\u2069`;
  return stamp(date, now, lang);
}
