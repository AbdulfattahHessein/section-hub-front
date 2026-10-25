import { AttendanceStatus } from '../../../shared/models/attendance.enums';

export type TagSeverity = 'success' | 'info' | 'warn' | 'danger' | 'secondary';

/** Optimus tag severity for a row's status; an unmarked row stays neutral. */
export function attendanceStatusSeverity(status: AttendanceStatus | null | undefined): TagSeverity {
  switch (status) {
    case AttendanceStatus.Present:
      return 'success';
    case AttendanceStatus.Absent:
      return 'danger';
    case AttendanceStatus.Late:
      return 'warn';
    case AttendanceStatus.Excused:
      return 'info';
    default:
      return 'secondary';
  }
}

/** Icon that stands for the status on the marking control. */
export function attendanceStatusIcon(status: AttendanceStatus): string {
  switch (status) {
    case AttendanceStatus.Present:
      return 'pi pi-check';
    case AttendanceStatus.Absent:
      return 'pi pi-times';
    case AttendanceStatus.Late:
      return 'pi pi-clock';
    case AttendanceStatus.Excused:
      return 'pi pi-file-edit';
    default:
      return 'pi pi-question';
  }
}
