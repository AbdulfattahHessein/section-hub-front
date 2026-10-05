import { Pipe } from '@angular/core';
import { AttendanceStatus } from '../../features/attendance/models/attendance.models';

/**
 * Maps AttendanceStatus to its translation key.
 * Usage: {{ status | attendanceStatus }} or {{ status | attendanceStatus | translate }}
 *
 * Example:
 *   <span>{{ row.status | attendanceStatus | translate }}</span>
 *   or simply: <span class="badge" [class]="attendanceBadgeClass(row.status)">{{ row.status | attendanceStatus | translate }}</span>
 */
@Pipe({ name: 'attendanceStatus', standalone: true })
export class AttendanceStatusPipe {
  transform(value: AttendanceStatus | null | undefined): string {
    if (value === undefined || value === null) return 'attendance.present';

    switch (value) {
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
}
