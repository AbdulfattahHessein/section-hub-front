import { Component, computed, input } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { Slot } from '../../models/section.models';

const weekdayKeys = [
  'days.sunday',
  'days.monday',
  'days.tuesday',
  'days.wednesday',
  'days.thursday',
  'days.friday',
  'days.saturday',
];

// Work-week order starting Saturday (Egypt), 0 = Sunday … 6 = Saturday.
const DAY_ORDER = [6, 0, 1, 2, 3, 4, 5];

const START_HOUR = 8;
const END_HOUR = 20;
const COLS = (END_HOUR - START_HOUR) * 2; // half-hour columns

interface Block {
  slot: Slot;
  colStart: number;
  colSpan: number;
  color: number;
}

function toMinutes(t: string): number {
  const [h = 0, m = 0] = t.split(':').map(Number);
  return h * 60 + (isNaN(m) ? 0 : m);
}

function hash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

@Component({
  selector: 'app-schedule-grid',
  standalone: true,
  imports: [TranslatePipe],
  templateUrl: './schedule-grid.component.html',
  styleUrl: './schedule-grid.component.css',
})
export class ScheduleGridComponent {
  readonly slots = input.required<Slot[]>();

  protected readonly hours = Array.from(
    { length: END_HOUR - START_HOUR },
    (_, i) => START_HOUR + i,
  );

  protected readonly cols = COLS;

  protected readonly rows = computed(() => {
    const byDay = new Map<number, Slot[]>();
    for (const s of this.slots()) {
      const list = byDay.get(s.dayOfWeek);
      if (list) list.push(s);
      else byDay.set(s.dayOfWeek, [s]);
    }
    return DAY_ORDER.map((day) => ({
      day,
      blocks: (byDay.get(day) ?? [])
        .slice()
        .sort((a, b) => a.startTime.localeCompare(b.startTime))
        .map((slot): Block => {
          const start = Math.max(
            1,
            Math.min(COLS, Math.floor((toMinutes(slot.startTime) - START_HOUR * 60) / 30) + 1),
          );
          const end = Math.max(
            start + 1,
            Math.min(COLS + 1, Math.ceil((toMinutes(slot.endTime) - START_HOUR * 60) / 30) + 1),
          );
          return {
            slot,
            colStart: start,
            colSpan: end - start,
            color: hash(slot.courseCode) % 6,
          };
        }),
    }));
  });

  dayKey(d: number): string {
    return weekdayKeys[d] ?? '';
  }

  shortTime(t: string): string {
    return t.slice(0, 5);
  }
}
