import { Component, input } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { LocalizedDatePipe } from '../../../../shared/pipes/localized-date.pipe';
import { AttendanceStatusPipe } from '../../../../shared/pipes/attendance-status.pipe';
import { AttendanceBadgeClassPipe } from '../../../../shared/pipes/attendance-badge-class.pipe';
import { ProfileAttendanceItem } from '../../models/student-profile.models';

@Component({
  selector: 'app-profile-history-table',
  standalone: true,
  imports: [TranslatePipe, LocalizedDatePipe, AttendanceStatusPipe, AttendanceBadgeClassPipe],
  templateUrl: './profile-history-table.component.html',
})
export class ProfileHistoryTableComponent {
  readonly rows = input.required<ProfileAttendanceItem[]>();
}
