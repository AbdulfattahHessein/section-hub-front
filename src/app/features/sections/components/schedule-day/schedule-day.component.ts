import { Component, input } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { Tag } from '@openng/optimus-ui/tag';
import { Card } from '@openng/optimus-ui/card';
import { TableModule } from '@openng/optimus-ui/table';
import { ShortTimePipe } from '../../../../shared/pipes/short-time.pipe';
import { WeekdayPipe } from '../../../../shared/pipes/weekday.pipe';
import { Slot } from '../../models/section.models';

@Component({
  selector: 'app-schedule-day',

  imports: [TableModule, Card, TranslatePipe, Tag, ShortTimePipe, WeekdayPipe],
  templateUrl: './schedule-day.component.html',
})
export class ScheduleDayComponent {
  readonly dayNumber = input.required<number>();
  readonly entries = input.required<Slot[]>();
  /** `auto` is resolved by the page, so the day only renders one layout. */
  readonly mode = input<'table' | 'cards'>('table');
  /** A TA reading their own week does not need their own name on every row. */
  readonly showTa = input(true);
}
