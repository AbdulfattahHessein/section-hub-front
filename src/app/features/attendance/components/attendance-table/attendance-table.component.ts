import { Component, input, output } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { TableModule } from '@openng/optimus-ui/table';
import { Tag } from '@openng/optimus-ui/tag';
import { Tooltip } from '@openng/optimus-ui/tooltip';
import { DisableWhenArchivedDirective } from '../../../../shared/disable-when-archived/disable-when-archived.directive';
import { AttendanceStatusPipe } from '../../../../shared/pipes/attendance-status.pipe';
import { AttendanceStatus } from '../../../../shared/models/attendance.enums';
import { AttendanceMark, AttendanceRow } from '../../models/attendance.models';
import {
  attendanceStatusIcon,
  attendanceStatusSeverity,
} from '../../../../shared/utils/attendance-status';

/**
 * The marking sheet as a table: one row per student, the saved status as a tag
 * and — while the sheet is open — the four marking buttons beside it. Staging
 * lives in the page, so this component only reports what was pressed.
 */
@Component({
  selector: 'app-attendance-table',

  imports: [
    TranslatePipe,
    ButtonDirective,
    TableModule,
    Tag,
    Tooltip,
    AttendanceStatusPipe,
    DisableWhenArchivedDirective,
  ],
  templateUrl: './attendance-table.component.html',
})
export class AttendanceTableComponent {
  readonly rows = input.required<AttendanceRow[]>();
  readonly statuses = input.required<AttendanceStatus[]>();
  /** Rows the TA changed but has not saved. */
  readonly dirtyIds = input<ReadonlySet<string>>(new Set<string>());
  readonly canMark = input<boolean>(false);
  readonly canBonus = input<boolean>(false);

  readonly mark = output<AttendanceMark>();
  readonly bonus = output<AttendanceRow>();

  protected readonly AttendanceStatus = AttendanceStatus;

  protected readonly isDirty = (row: AttendanceRow): boolean => this.dirtyIds().has(row.studentId);

  protected readonly hasExcuseReason = (row: AttendanceRow): boolean =>
    row.status === AttendanceStatus.Excused && !!row.excusedReason;

  protected severity(status: AttendanceStatus) {
    return attendanceStatusSeverity(status);
  }

  protected icon(status: AttendanceStatus) {
    return attendanceStatusIcon(status);
  }

  protected markRow(row: AttendanceRow, status: AttendanceStatus) {
    this.mark.emit({ studentId: row.studentId, status, reason: null });
  }
}
