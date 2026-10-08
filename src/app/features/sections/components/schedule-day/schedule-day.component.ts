import { Component, input } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { ShortTimePipe } from '../../../../shared/pipes/short-time.pipe';
import { WeekdayPipe } from '../../../../shared/pipes/weekday.pipe';
import { Slot } from '../../models/section.models';

@Component({
  selector: 'app-schedule-day',
  standalone: true,
  imports: [TranslatePipe, ShortTimePipe, WeekdayPipe],
  templateUrl: './schedule-day.component.html',
})
export class ScheduleDayComponent {
  readonly dayNumber = input.required<number>();
  readonly entries = input.required<Slot[]>();
}
