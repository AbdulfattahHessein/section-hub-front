import { Pipe } from '@angular/core';

/**
 * Trims a "HH:mm:ss" time string to "HH:mm".
 * Usage: {{ row.startTime | shortTime }}
 */
@Pipe({ name: 'shortTime' })
export class ShortTimePipe {
  transform(value: string | null | undefined): string {
    return value?.slice(0, 5) ?? '';
  }
}
