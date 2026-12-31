import { Component, computed, input } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { ShortTimePipe } from '../../../../shared/pipes/short-time.pipe';
import { WeekdayPipe } from '../../../../shared/pipes/weekday.pipe';
import { Slot } from '../../models/section.models';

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
  /** True when another block on the same day runs over the same half-hours. */
  clash: boolean;
}

function toMinutes(t: string) {
  const [h = 0, m = 0] = t.split(':').map(Number);
  return h * 60 + (isNaN(m) ? 0 : m);
}

function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

@Component({
  selector: 'app-schedule-grid',

  imports: [TranslatePipe, ShortTimePipe, WeekdayPipe],
  templateUrl: './schedule-grid.component.html',
})
export class ScheduleGridComponent {
  readonly slots = input.required<Slot[]>();
  /** A TA reading their own week does not need their own name on every block. */
  readonly showTa = input(true);

  /** Background tint per colour bucket. Static strings so Tailwind sees them. */
  protected readonly tones = [
    'bg-[color-mix(in_oklab,var(--color-primary)_16%,transparent)]',
    'bg-[color-mix(in_oklab,var(--color-secondary)_18%,transparent)]',
    'bg-[color-mix(in_oklab,var(--color-accent)_20%,transparent)]',
    'bg-[color-mix(in_oklab,var(--color-info)_18%,transparent)]',
    'bg-[color-mix(in_oklab,var(--color-success)_16%,transparent)]',
    'bg-[color-mix(in_oklab,var(--color-warning)_20%,transparent)]',
  ];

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
      blocks: this.markClashes((byDay.get(day) ?? [])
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
            clash: false,
          };
        })),
    }));
  });

  /**
   * Two blocks in the same half-hours are one cell holding two sections, not two hours in a row.
   * The grid places them by time, so without this they read as consecutive; marking them says
   * what the student is looking at: an hour they cannot attend twice.
   */
  private markClashes(blocks: Block[]): Block[] {
    for (let i = 0; i < blocks.length; i++) {
      for (let j = i + 1; j < blocks.length; j++) {
        const a = blocks[i];
        const b = blocks[j];
        if (a.colStart < b.colStart + b.colSpan && b.colStart < a.colStart + a.colSpan) {
          a.clash = true;
          b.clash = true;
        }
      }
    }
    return blocks;
  }
}
