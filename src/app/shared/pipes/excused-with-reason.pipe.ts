import { Pipe } from '@angular/core';
import { AttendanceStatus } from '../models/attendance.enums';

/**
 * Whether the row is an excused absence with a recorded reason.
 * Usage: @if (row | excusedWithReason) { ... }
 *
 * Takes the shape it needs rather than the attendance feature's row type: the pipe is
 * shared, so it must not depend on the feature that happens to produce the first caller.
 */
@Pipe({ name: 'excusedWithReason' })
export class ExcusedWithReasonPipe {
  transform(
    row: { status?: AttendanceStatus | null; excusedReason?: string | null } | null | undefined,
  ) {
    return !!row && row.status === AttendanceStatus.Excused && !!row.excusedReason;
  }
}
