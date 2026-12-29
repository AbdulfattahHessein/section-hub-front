import { describe, expect, it } from 'vitest';
import { buildTermWeeks, formatWeekRange } from './term-weeks';

describe('buildTermWeeks', () => {
  it('produces no weeks when the term has no dates', () => {
    expect(buildTermWeeks(undefined, undefined)).toEqual([]);
    expect(buildTermWeeks('2026-09-20', null)).toEqual([]);
  });

  it('starts the first week on the Saturday and runs whole Saturday-to-Friday weeks', () => {
    // Term 1 as the faculty gave it: Saturday 19 Sep 2026 to Friday 18 Dec 2026, 13 weeks.
    const weeks = buildTermWeeks('2026-09-19T00:00:00', '2026-12-18T00:00:00');
    expect(weeks.length).toBe(13);
    expect(weeks[0].start.getDay()).toBe(6); // Saturday
    expect(weeks[0].end.getDay()).toBe(5); // Friday
    expect(weeks[12].end.getMonth()).toBe(11);
    expect(weeks[12].end.getDate()).toBe(18);
  });

  it('counts twenty-one weeks for the second term', () => {
    // Saturday 6 Feb 2027 to Friday 2 Jul 2027.
    const weeks = buildTermWeeks('2027-02-06T00:00:00', '2027-07-02T00:00:00');
    expect(weeks.length).toBe(21);
    expect(weeks[0].start.getDay()).toBe(6);
    expect(weeks[20].end.getDay()).toBe(5);
  });

  it('snaps a mid-week start back to the Saturday', () => {
    const weeks = buildTermWeeks('2026-09-20T00:00:00', '2026-10-31T00:00:00'); // a Sunday
    expect(weeks[0].start.getDay()).toBe(6);
    expect(weeks[0].start.getDate()).toBe(19);
  });

  it('covers every day of the term without gaps', () => {
    const weeks = buildTermWeeks('2026-09-20T00:00:00', '2026-12-26T00:00:00');
    for (let i = 1; i < weeks.length; i++) {
      const nextDay = new Date(weeks[i - 1].end.getFullYear(), weeks[i - 1].end.getMonth(), weeks[i - 1].end.getDate() + 1);
      expect(weeks[i].start.getDate()).toBe(nextDay.getDate());
      expect(weeks[i].start.getMonth()).toBe(nextDay.getMonth());
    }
  });

  it('labels a week with its Saturday-to-Friday range', () => {
    const weeks = buildTermWeeks('2026-09-20T00:00:00', '2026-10-31T00:00:00');
    // The first week starts on Saturday 19 Sep even though the term is dated from the Sunday.
    // Latin digits, both numbers padded, one en dash, and no bidi marks inside: those marks are
    // what split the range into pieces and ran the two dates together in the RTL line.
    expect(formatWeekRange(weeks[0], 'ar')).toBe('\u206619/09 – 25/09\u2069');
  });
});
