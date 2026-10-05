import { Pipe } from '@angular/core';
import { AttendanceStatus } from '../../features/attendance/models/attendance.models';

/**
 * Maps AttendanceStatus to Tailwind badge classes.
 * Usage: [class]="status | attendanceBadgeClass"
 *
 * Example:
 *   <span [class]="row.status | attendanceBadgeClass">...</span>
 */
@Pipe({ name: 'attendanceBadgeClass', standalone: true })
export class AttendanceBadgeClassPipe {
  transform(value: AttendanceStatus): string {
    switch (value) {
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