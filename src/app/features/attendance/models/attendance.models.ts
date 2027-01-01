// Shared enum: the app shell and the display pipes read it too, so it cannot live here.
import { AttendanceStatus } from '../../../shared/models/attendance.enums';

/** One row the TA changed but has not saved yet. */
export interface AttendanceMark {
  studentId: string;
  status: AttendanceStatus;
  reason: string | null;
}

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
  /** When the student confirmed from their own phone; null if they never did. */
  confirmedAt?: string | null;
  /** The address a QR confirmation came from — null for a row a TA wrote. */
  checkInIp?: string | null;
  /** True when another student on this sheet confirmed from the same address. */
  sharesCheckInIp?: boolean;
}

/** The absence thresholds an administrator tunes (stored server-side). */
export interface AttendanceSettings {
  warningAbsencePercent: number;
  denialAbsencePercent: number;
  riskAttendancePercent: number;
  /** How long a QR check-in window stays open, in minutes. */
  checkInWindowMinutes: number;
  /** How long one QR code stays current, in seconds. */
  checkInRotateSeconds: number;
  /** Minutes after a session's start that a scan still counts as on time; later is «متأخر». */
  checkInLateGraceMinutes: number;
  /** Admin kill switch for the absence email copies. */
  emailNotificationsEnabled: boolean;
}

/**
 * The QR window a session has open. `isOpen` false means there is nothing to show —
 * either it was never opened or it has expired or been closed.
 */
export interface CheckInCodeState {
  isOpen: boolean;
  token?: string | null;
  path?: string | null;
  url?: string | null;
  /** The code itself as an SVG data URI, so the panel needs no QR library. */
  qrDataUri?: string | null;
  expiresAt?: string | null;
  /** When the code on screen stops being current, and how long a rotation lasts. */
  rotatesAt?: string | null;
  rotateSeconds?: number;
  /** True while the TA has stopped the rotation: the code holds until they resume. */
  isRotationPaused?: boolean;
  checkedIn: number;
  roster: number;
}

/** Why a student cannot confirm, as a code the page translates. */
export type CheckInBlockedReason = 'expired' | 'closed' | 'notEnrolled' | 'alreadyMarked';

/** What a student's phone shows after scanning the code. */
export interface CheckInPreview {
  sectionId: string;
  courseCode: string;
  courseTitle: string;
  sectionNumber: string;
  weekNumber: number;
  date: string;
  startTime: string;
  endTime: string;
  venueName?: string | null;
  taName?: string | null;
  isOpen: boolean;
  expiresAt?: string | null;
  myStatus?: AttendanceStatus | null;
  canCheckIn: boolean;
  blockedReason?: CheckInBlockedReason | null;
}

/** The row a confirmation wrote. */
export interface CheckInResult {
  status: AttendanceStatus;
  checkedInAt: string;
  courseCode: string;
  courseTitle: string;
  sectionNumber: string;
}

/** A student's absence standing in one section (their own data). */
export interface SectionAbsence {
  sectionId: string;
  courseCode: string;
  courseTitle: string;
  sectionNumber: string;
  marked: number;
  absent: number;
  /** Sessions held that this student attended. */
  attended: number;
  rate: number;
  /** The term's teaching weeks — the denominator the rate and the banner are measured against. */
  teachingWeeks: number;
  absencePercent: number;
  /** The section's TA — who the warning tells the student to go to. */
  taName?: string | null;
  /** none | warning | denial — the thresholds live on the server. */
  level: 'none' | 'warning' | 'denial';
}

export interface AbsenceWatch {
  sections: SectionAbsence[];
  warningPercent: number;
  denialPercent: number;
}

/** One student at or past the absence line, in a section the caller teaches. */
export interface FlaggedStudent {
  studentId: string;
  name: string;
  universityCode?: string | null;
  sectionId: string;
  courseCode: string;
  courseTitle: string;
  sectionNumber: string;
  marked: number;
  absent: number;
  /** Sessions held that this student attended — the other half of the fraction. */
  attended: number;
  rate: number;
  /** The term's teaching weeks — the denominator absencePercent is measured against. */
  teachingWeeks: number;
  absencePercent: number;
  level: 'none' | 'warning' | 'denial';
}

export interface FlaggedStudents {
  students: FlaggedStudent[];
  warningPercent: number;
  denialPercent: number;
}
