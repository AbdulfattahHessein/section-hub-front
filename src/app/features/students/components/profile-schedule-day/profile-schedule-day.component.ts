import { Component, input } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { LocalizedDatePipe } from '../../../../shared/pipes/localized-date.pipe';
import { SessionStatus } from '../../../sections/models/section.models';
import { ProfileScheduleItem } from '../../models/student-profile.models';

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
  selector: 'app-profile-schedule-day',
  standalone: true,
  imports: [TranslatePipe, LocalizedDatePipe],
  templateUrl: './profile-schedule-day.component.html',
})
export class ProfileScheduleDayComponent {
  readonly date = input.required<string>();
  readonly entries = input.required<ProfileScheduleItem[]>();

  dayKey(date: string): string {
    return weekdayKeys[new Date(date + 'T00:00').getDay()];
  }

  sessionKey(s: number): string {
    switch (s) {
      case SessionStatus.Scheduled:
        return 'sections.scheduled';
      case SessionStatus.Rescheduled:
        return 'sections.rescheduled';
      case SessionStatus.Cancelled:
        return 'sections.cancelled';
      case SessionStatus.Makeup:
        return 'sections.makeup';
      case SessionStatus.Completed:
        return 'sections.completed';
      default:
        return 'sections.scheduled';
    }
  }

  sessionBadge(s: number): string {
    switch (s) {
      case SessionStatus.Scheduled:
        return 'badge-soft badge-primary';
      case SessionStatus.Rescheduled:
        return 'badge-soft badge-warning';
      case SessionStatus.Cancelled:
        return 'badge-soft badge-error';
      case SessionStatus.Makeup:
        return 'badge-soft badge-warning';
      case SessionStatus.Completed:
        return 'badge-soft badge-success';
      default:
        return 'badge-soft badge-neutral';
    }
  }

  shortTime(t: string): string {
    return t.slice(0, 5);
  }
}
