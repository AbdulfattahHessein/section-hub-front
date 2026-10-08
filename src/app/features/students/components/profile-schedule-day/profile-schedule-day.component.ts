import { Component, input } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { LocalizedDatePipe } from '../../../../shared/pipes/localized-date.pipe';
import { SessionStatusBadgeClassPipe } from '../../../../shared/pipes/session-status-class.pipe';
import { SessionStatusPipe } from '../../../../shared/pipes/session-status.pipe';
import { ShortTimePipe } from '../../../../shared/pipes/short-time.pipe';
import { WeekdayPipe } from '../../../../shared/pipes/weekday.pipe';
import { ProfileScheduleItem } from '../../models/student-profile.models';

@Component({
  selector: 'app-profile-schedule-day',
  standalone: true,
  imports: [
    TranslatePipe,
    LocalizedDatePipe,
    SessionStatusPipe,
    ShortTimePipe,
    SessionStatusBadgeClassPipe,
    WeekdayPipe,
  ],
  templateUrl: './profile-schedule-day.component.html',
})
export class ProfileScheduleDayComponent {
  readonly date = input.required<string>();
  readonly entries = input.required<ProfileScheduleItem[]>();
}
