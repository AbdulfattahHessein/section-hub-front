import { Pipe } from '@angular/core';

const WEEKDAY_KEYS = [
  'days.sunday',
  'days.monday',
  'days.tuesday',
  'days.wednesday',
  'days.thursday',
  'days.friday',
  'days.saturday',
];

/**
 * Maps a DayOfWeek number (0-6) or an ISO date string to its translation key.
 * Usage: {{ day | weekday | translate }}
 */
@Pipe({ name: 'weekday', standalone: true })
export class WeekdayPipe {
  transform(value: number | string | null | undefined): string {
    if (value === null || value === undefined) return '';
    const day = typeof value === 'number' ? value : new Date(`${value}T00:00`).getDay();
    return WEEKDAY_KEYS[day] ?? '';
  }
}
