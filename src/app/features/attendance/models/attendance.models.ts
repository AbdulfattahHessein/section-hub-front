// Shared enum: the app shell and the display pipes read it too, so it cannot live here.
import { AttendanceStatus } from '../../../shared/models/attendance.enums';

export interface AttendanceRow {
  studentId: string;
  name: string;
  universityCode?: string | null;
  status?: AttendanceStatus | null;
  isGuest: boolean;
  excusedReason?: string | null;
}
