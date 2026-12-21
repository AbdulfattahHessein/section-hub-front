import { describe, expect, it } from 'vitest';
import { isoOfDay, tomorrowOf } from './agenda-date';

/**
 * The agenda date is derived from a weekday chip, so the wrap at the end of the
 * week and the month boundary are exactly where it can go wrong silently.
 */
describe('isoOfDay', () => {
  // Sunday 2026-12-20.
  const sunday = new Date(2026, 11, 20, 10, 0, 0);

  it('returns today for the current weekday', () => {
    expect(isoOfDay(0, sunday)).toBe('2026-12-20');
  });

  it('walks forward within the week', () => {
    expect(isoOfDay(3, sunday)).toBe('2026-12-23');
  });

  it('wraps to next week instead of the past', () => {
    // Saturday is the last day; from Sunday it is six days ahead.
    expect(isoOfDay(6, sunday)).toBe('2026-12-26');
    // From Saturday, Sunday means tomorrow.
    expect(isoOfDay(0, new Date(2026, 11, 26))).toBe('2026-12-27');
  });

  it('crosses a month boundary', () => {
    expect(isoOfDay(1, new Date(2026, 11, 31))).toBe('2027-01-04');
  });
});

describe('tomorrowOf', () => {
  it('is the next weekday and date', () => {
    expect(tomorrowOf(new Date(2026, 11, 20))).toEqual({ day: 1, iso: '2026-12-21' });
  });

  it('wraps after Saturday', () => {
    expect(tomorrowOf(new Date(2026, 11, 26))).toEqual({ day: 0, iso: '2026-12-27' });
  });
});
