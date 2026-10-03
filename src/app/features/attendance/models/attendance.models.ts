export enum AttendanceStatus {
  Present = 1,
  Absent = 2,
  Late = 3,
  Excused = 4,
}

export interface AttendanceRow {
  studentId: string;
  name: string;
  universityCode?: string | null;
  status?: AttendanceStatus | null;
  isGuest: boolean;
  excusedReason?: string | null;
}
