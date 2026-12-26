import { describe, expect, it } from 'vitest';
import { buildTermWeeks, formatWeekRange } from './term-weeks';

describe('buildTermWeeks', () => {
  it('produces no weeks when the term has no dates', () => {
    expect(buildTermWeeks(undefined, undefined)).toEqual([]);
    expect(buildTermWeeks('2026-09-20', null)).toEqual([]);
  });

  it('counts whole weeks from the start and keeps a partial last week', () => {
    // 2026-09-20 (Sunday) → 2026-12-26 is 14 weeks minus a day: 14 rows, the last one short.
    const weeks = buildTermWeeks('2026-09-20T00:00:00', '2026-12-26T00:00:00');
    expect(weeks.length).toBe(14);
    expect(weeks[0].number).toBe(1);
    expect(weeks[0].start.getDate()).toBe(20);
    expect(weeks[13].end.getDate()).toBe(26);
  });

  it('covers every day of the term without gaps', () => {
    const weeks = buildTermWeeks('2026-09-20T00:00:00', '2026-12-26T00:00:00');
    for (let i = 1; i < weeks.length; i++) {
      const nextDay = new Date(weeks[i - 1].end.getFullYear(), weeks[i - 1].end.getMonth(), weeks[i - 1].end.getDate() + 1);
      expect(weeks[i].start.getDate()).toBe(nextDay.getDate());
      expect(weeks[i].start.getMonth()).toBe(nextDay.getMonth());
    }
  });

  it('labels a week with its own range', () => {
    const weeks = buildTermWeeks('2026-09-20T00:00:00', '2026-10-31T00:00:00');
    expect(formatWeekRange(weeks[0], 'ar')).toContain('٢٠');
  });
});
