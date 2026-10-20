// Shared enum: the app shell and the display pipes read it too, so it cannot live here.
import { AttendanceStatus } from '../../../shared/models/attendance.enums';

export interface AttendanceRow {
  studentId: string;
  name: string;
  universityCode?: string | null;
  status?: AttendanceStatus | null;
  isGuest: boolean;
  excusedReason?: string | null;

  /** Course-wide marked sessions for this student — the warning's denominator. */
  marked?: number;
  /** Course-wide absences: the only status that lowers the rate. */
  absent?: number;
  /** Course-wide attendance rate, the same number the warning and risk list use. */
  rate?: number;
  /** When this session's row was last written; null while unmarked. */
  markedAt?: string | null;
  /** Who wrote it last, from the audit fields every entity carries. */
  markedBy?: string | null;
}
