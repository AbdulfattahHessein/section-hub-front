import { Component, input, output, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { TranslatePipe } from '@ngx-translate/core';
import { DynamicValidatorMessage } from '../../../../shared/dynamic-error/core/dynamic-validator-message.directive';
import { AttendanceRow, AttendanceStatus } from '../../models/attendance.models';

export interface AttendanceMark {
  studentId: string;
  status: AttendanceStatus;
  reason: string | null;
}

@Component({
  selector: 'app-attendance-table',
  standalone: true,
  imports: [ReactiveFormsModule, TranslatePipe, DynamicValidatorMessage],
  templateUrl: './attendance-table.component.html',
})
export class AttendanceTableComponent {
  readonly rows = input.required<AttendanceRow[]>();
  readonly statuses = input.required<AttendanceStatus[]>();
  readonly savingId = input<string | null>(null);
  readonly canMark = input<boolean>(false);

  readonly mark = output<AttendanceMark>();

  protected readonly AttendanceStatus = AttendanceStatus;

  protected readonly excuseTargetId = signal<string | null>(null);
  protected readonly excuseForm = new FormGroup({
    reason: new FormControl<string>('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(500)],
    }),
  });

  statusKey(s: AttendanceStatus): string {
    switch (s) {
      case AttendanceStatus.Present:
        return 'attendance.present';
      case AttendanceStatus.Absent:
        return 'attendance.absent';
      case AttendanceStatus.Late:
        return 'attendance.late';
      case AttendanceStatus.Excused:
        return 'attendance.excused';
    }
  }

  setStatus(row: AttendanceRow, status: AttendanceStatus): void {
    if (status === AttendanceStatus.Excused) {
      this.excuseTargetId.set(row.studentId);
      this.excuseForm.reset({ reason: row.excusedReason ?? '' });
      return;
    }
    this.excuseTargetId.set(null);
    this.mark.emit({ studentId: row.studentId, status, reason: null });
  }

  submitExcuse(row: AttendanceRow): void {
    if (this.excuseForm.invalid) {
      this.excuseForm.markAllAsTouched();
      return;
    }
    const reason = this.excuseForm.getRawValue().reason.trim();
    this.excuseTargetId.set(null);
    this.mark.emit({ studentId: row.studentId, status: AttendanceStatus.Excused, reason });
  }
}
