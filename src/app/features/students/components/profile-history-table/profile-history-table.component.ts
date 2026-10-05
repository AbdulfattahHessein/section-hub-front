import { Component, input } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { LocalizedDatePipe } from '../../../../shared/pipes/localized-date.pipe';
import { AttendanceStatus } from '../../models/student-profile.models';
import { ProfileAttendanceItem } from '../../models/student-profile.models';

@Component({
  selector: 'app-profile-history-table',
  standalone: true,
  imports: [TranslatePipe, LocalizedDatePipe],
  templateUrl: './profile-history-table.component.html',
})
export class ProfileHistoryTableComponent {
  readonly rows = input.required<ProfileAttendanceItem[]>();

  attendanceKey(s: number): string {
    switch (s) {
      case AttendanceStatus.Present:
        return 'attendance.present';
      case AttendanceStatus.Absent:
        return 'attendance.absent';
      case AttendanceStatus.Late:
        return 'attendance.late';
      case AttendanceStatus.Excused:
        return 'attendance.excused';
      default:
        return 'attendance.absent';
    }
  }

  attendanceBadge(s: number): string {
    switch (s) {
      case AttendanceStatus.Present:
        return 'badge-soft badge-success';
      case AttendanceStatus.Absent:
        return 'badge-soft badge-error';
      case AttendanceStatus.Late:
        return 'badge-soft badge-warning';
      case AttendanceStatus.Excused:
        return 'badge-soft badge-primary';
      default:
        return 'badge-soft badge-neutral';
    }
  }
}
