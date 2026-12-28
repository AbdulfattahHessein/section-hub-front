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
import { AR_LOCALE, localeFor } from '../../../../shared/utils/format-locale';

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

  /**
   * One segment of the status control: the current state is filled with its own colour, the
   * others stay quiet, so the row reads as "this is the state" rather than three choices.
   */
  protected segmentClass(current: boolean) {
    const base =
      'grid size-8 place-items-center border-e border-surface text-xs transition-colors last:border-e-0 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2';

    return current ? `${base} text-white` : `${base} text-muted-color hover:bg-emphasis`;
  }

  /** The fill for the segment that is the row's current state; nothing for the others. */
  protected segmentTone(status: AttendanceStatus, current: AttendanceStatus | null | undefined) {
    if (current !== status) return null;

    return status === AttendanceStatus.Present
      ? 'var(--tone-green)'
      : status === AttendanceStatus.Absent
        ? 'var(--color-error)'
        : status === AttendanceStatus.Late
          ? 'var(--tone-amber)'
          : 'var(--p-primary-color)';
  }

  /** Who wrote this row last, for the hover on the status tag. */
  protected lastChange(row: AttendanceRow): string {
    if (!row.markedBy && !row.markedAt) return '';
    const who = row.markedBy ?? '';
    // Date day-first, clock time on the 24-hour clock, both in Latin digits.
    const when = row.markedAt
      ? `${new Date(row.markedAt).toLocaleDateString(AR_LOCALE)} ${new Date(
          row.markedAt,
        ).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false })}`
      : '';
    return [who, when].filter(Boolean).join(' — ');
  }

  /**
   * The student's own confirmation, kept separate from who set the mark: the TA's line says
   * who decided the status, this one says the student turned up and showed it.
   */
  protected confirmedLabel(row: AttendanceRow): string {
    if (!row.confirmedAt) return '';
    return `${new Date(row.confirmedAt).toLocaleDateString(AR_LOCALE)} ${new Date(
      row.confirmedAt,
    ).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false })}`;
  }

  protected markRow(row: AttendanceRow, status: AttendanceStatus) {
    this.mark.emit({ studentId: row.studentId, status, reason: null });
  }
}
