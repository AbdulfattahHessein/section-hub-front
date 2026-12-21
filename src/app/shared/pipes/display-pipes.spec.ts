import { describe, expect, it } from 'vitest';
import { ShortTimePipe } from './short-time.pipe';
import { WeekdayPipe } from './weekday.pipe';

/**
 * The two pipes every table cell goes through: a weekday is a translation key, and a time
 * column is "HH:mm". Getting them wrong is silent - the cell renders, just wrongly.
 */
describe('WeekdayPipe', () => {
  const pipe = new WeekdayPipe();

  it('maps a JS day number to its translation key', () => {
    expect(pipe.transform(0)).toBe('days.sunday');
    expect(pipe.transform(6)).toBe('days.saturday');
  });

  it('reads an ISO date in local time', () => {
    // 2026-12-21 is a Monday.
    expect(pipe.transform('2026-12-21')).toBe('days.monday');
  });

  it('renders nothing for a missing day', () => {
    expect(pipe.transform(null)).toBe('');
    expect(pipe.transform(undefined)).toBe('');
  });
});

describe('ShortTimePipe', () => {
  const pipe = new ShortTimePipe();

  it('drops the seconds of a full time', () => {
    expect(pipe.transform('08:30:00')).toBe('08:30');
  });

  it('keeps an already short time', () => {
    expect(pipe.transform('23:59')).toBe('23:59');
  });

  it('renders nothing for a missing time', () => {
    expect(pipe.transform(null)).toBe('');
  });
});
