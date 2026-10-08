import { Pipe } from '@angular/core';
import { AttendanceRow, AttendanceStatus } from '../../features/attendance/models/attendance.models';

/**
 * Whether the row is an excused absence with a recorded reason.
 * Usage: @if (row | excusedWithReason) { ... }
 */
@Pipe({ name: 'excusedWithReason', standalone: true })
export class ExcusedWithReasonPipe {
  transform(row: AttendanceRow | null | undefined): boolean {
    return !!row && row.status === AttendanceStatus.Excused && !!row.excusedReason;
  }
}
