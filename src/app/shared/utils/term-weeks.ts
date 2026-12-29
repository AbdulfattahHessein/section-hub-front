import { AR_LOCALE, localeFor } from './format-locale';
/**
 * The term's weeks, derived from its own start and end dates.
 *
 * A week runs Saturday to Friday: the first week starts on the Saturday on or
 * before the term's first day and the last one runs to its Friday, so a term of
 * thirteen whole weeks reads as thirteen weeks rather than thirteen-and-a-bit.
 * Nothing here invents a week count: a term with no dates produces no weeks, and
 * the pages that need them say so instead of offering week numbers that mean
 * nothing yet.
 */
export interface TermWeek {
  number: number;
  start: Date;
  end: Date;
}

/** Calendar-day arithmetic: adding milliseconds drifts by an hour across a DST change. */
function addDays(date: Date, days: number): Date {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  d.setDate(d.getDate() + days);
  return d;
}

/** The Saturday on or before a date: the first day of its week. */
export function startOfWeek(date: Date): Date {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  // getDay(): Sunday is 0, Saturday is 6. Saturday is the first day of the week here.
  d.setDate(d.getDate() - ((d.getDay() + 1) % 7));
  return d;
}

export function buildTermWeeks(start?: string | null, end?: string | null): TermWeek[] {
  if (!start || !end) return [];
  const from = new Date(start);
  const to = new Date(end);
  if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime())) return [];
  if (to.getTime() < from.getTime()) return [];

  const weeks: TermWeek[] = [];
  const last = new Date(to.getFullYear(), to.getMonth(), to.getDate());
  const first = startOfWeek(new Date(from.getFullYear(), from.getMonth(), from.getDate()));
  let cursor = first;
  let number = 1;
  while (cursor.getTime() <= last.getTime()) {
    weeks.push({ number, start: new Date(cursor), end: addDays(cursor, 6) });
    cursor = addDays(cursor, 7);
    number += 1;
  }
  return weeks;
}

/**
 * "٢٠‏/٩ – ٢٦‏/٩" — the week's own range, in the language the UI is in.
 *
 * Wrapped in left-to-right isolates (U+2066 … U+2069) because the whole page is
 * right-to-left: without them the range renders backwards, and an option label
 * cannot carry a <bdi> element, so the isolation has to be in the text itself.
 */
export function formatWeekRange(week: TermWeek, lang: string): string {
  const locale = localeFor(lang);
  const day = new Intl.DateTimeFormat(locale, { day: '2-digit', month: '2-digit' });
  // The Arabic pattern drops an RLM between the parts; inside an RTL line those marks split the
  // range into pieces and the two dates run into each other ("10/ · 1710/23"). Strip them and
  // pad both numbers, so the range is one even run: 10/10 – 16/10.
  const one = (date: Date) => day.format(date).replace(/[\u200e\u200f]/g, '');
  return `\u2066${one(week.start)} – ${one(week.end)}\u2069`;
}
