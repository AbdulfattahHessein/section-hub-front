import { Component, input } from '@angular/core';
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

@Component({
  selector: 'app-schedule-day',
  standalone: true,
  imports: [TranslatePipe],
  templateUrl: './schedule-day.component.html',
})
export class ScheduleDayComponent {
  readonly dayNumber = input.required<number>();
  readonly entries = input.required<Slot[]>();

  dayKey(d: number): string {
    return weekdayKeys[d] ?? '';
  }

  shortTime(t: string): string {
    return t.slice(0, 5);
  }
}
