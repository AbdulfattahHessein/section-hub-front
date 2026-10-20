import { Component, input, output, signal } from '@angular/core';
import { FormField, FormRoot, form, maxLength, required } from '@angular/forms/signals';
import { TranslatePipe } from '@ngx-translate/core';
import { DisableWhenArchivedDirective } from '../../../../shared/disable-when-archived/disable-when-archived.directive';
import { DynamicValidatorMessage } from '../../../../shared/dynamic-signal-error/dynamic-error-message.directive';
import { AttendanceBadgeClassPipe } from '../../../../shared/pipes/attendance-badge-class.pipe';
import { AttendanceStatusPipe } from '../../../../shared/pipes/attendance-status.pipe';
import { AttendanceRow } from '../../models/attendance.models';
import { AttendanceStatus } from '../../../../shared/models/attendance.enums';

export interface AttendanceMark {
  studentId: string;
  status: AttendanceStatus;
  reason: string | null;
}

@Component({
  selector: 'app-attendance-table',

  imports: [
    FormField,
    FormRoot,
    TranslatePipe,
    DynamicValidatorMessage,
    AttendanceStatusPipe,
    AttendanceBadgeClassPipe,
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

  readonly mark = output<AttendanceMark>();

  protected readonly excuseTargetId = signal<string | null>(null);

  private readonly model = signal({ reason: '' });

  protected readonly excuseForm = form(
    this.model,
    (p) => {
      required(p.reason);
      maxLength(p.reason, 500);
    },
    {
      submission: {
        action: async () => {
          const targetId = this.excuseTargetId();
          if (!targetId) return undefined;
          const reason = this.model().reason.trim();
          this.excuseTargetId.set(null);
          this.mark.emit({ studentId: targetId, status: AttendanceStatus.Excused, reason });
          return undefined;
        },
      },
    },
  );

  protected readonly isExcusedWithReason = (row: AttendanceRow): boolean =>
    row.status === AttendanceStatus.Excused && !!row.excusedReason;

  protected readonly isDirty = (row: AttendanceRow): boolean => this.dirtyIds().has(row.studentId);

  setStatus(row: AttendanceRow, status: AttendanceStatus) {
    if (status === AttendanceStatus.Excused) {
      this.excuseTargetId.set(row.studentId);
      this.excuseForm().reset({ reason: row.excusedReason ?? '' });
      return;
    }
    this.excuseTargetId.set(null);
    this.mark.emit({ studentId: row.studentId, status, reason: null });
  }
}
