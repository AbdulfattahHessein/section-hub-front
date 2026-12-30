// Shared enum: the dashboards and the shared session-status pipes read it too, so it
// cannot live here.
import { AttendanceStatus } from '../../../shared/models/attendance.enums';
import { SessionStatus } from '../../../shared/models/sections.enums';

/** System.DayOfWeek: Sunday=0 .. Saturday=6 */
export const WeekDays = [0, 1, 2, 3, 4, 5, 6] as const;
export type WeekDay = (typeof WeekDays)[number];

export interface SectionStaffMember {
  tA_UserId: string;
  tA_Name: string;
  isPrimary: boolean;
}

export interface SectionSlotBrief {
  venueId: string;
  venueName: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
}

export interface Section {
  id: string;
  courseOfferingId: string;
  courseCode: string;
  courseTitle: string;
  termId: string;
  termType: number;
  academicYearName: string;
  /** The term's own dates: every week the forms offer is generated from them. */
  termStartDate?: string;
  termEndDate?: string;
  sectionNumber: string;
  maxCapacity: number;
  enrolled: number;
  staff: SectionStaffMember[];
  slots: SectionSlotBrief[];
  scheduleSlotsCount: number;
}

/** Paged section listing filters (all optional except paging). */
export interface SectionsFilter {
  courseOfferingId?: string | null;
  termId?: string;
  searchTerm?: string;
  venueId?: string | null;
  tAUserId?: string | null;
  isFull?: boolean | null;
  page: number;
  pageSize: number;
}

export interface SectionPayload {
  courseOfferingId: string;
  sectionNumber: string;
  maxCapacity: number;
}

export interface SectionStats {
  total: number;
  capacity: number;
  enrolled: number;
}

export interface Slot {
  id: string;
  sectionId: string;
  sectionNumber: string;
  courseCode: string;
  courseTitle: string;
  venueId: string;
  venueName: string;
  taName: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
}

export interface SlotPayload {
  sectionId: string;
  venueId: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
}

export interface Session {
  id: string;
  sectionId: string;
  courseOfferingId: string;
  sectionNumber: string;
  courseCode: string;
  courseTitle: string;
  weekNumber: number;
  /** Week counted from the term's start; null when the date is outside the term. */
  termWeek?: number | null;
  /** True when the session's date falls before the term starts or after it ends. */
  outsideTerm?: boolean;
  venueId: string;
  venueName: string;
  date: string;
  startTime: string;
  endTime: string;
  effectiveTA_Id: string;
  effectiveTA_Name: string;
  status: SessionStatus;
  changeReason?: string | null;
  /** Null while the sheet is still open; set once it is signed off. */
  attendanceClosedAt?: string | null;
  /** The server's delivery state: cancelled / held / pending / rescheduled / upcoming. */
  attendanceState?: string | null;
  attendanceClosedBy_Name?: string | null;
  /** Why the sheet was last reopened after a sign-off. */
  attendanceEditReason?: string | null;
  /** Set on a makeup: the session it compensates. */
  makeupForSessionId?: string | null;
}

export interface SessionStats {
  total: number;
  scheduledCount: number;
  rescheduledCount: number;
  cancelledCount: number;
  makeupCount: number;
  completedCount: number;
}

export interface TaScheduleRow {
  sectionId: string;
  sectionNumber: string;
  courseCode: string;
  courseTitle: string;
  venueId: string;
  venueName: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  isPrimary: boolean;
  isActual: boolean;
  sessionStatus?: SessionStatus | null;
  date?: string | null;
}

export interface VenueScheduleRow {
  sectionId: string;
  sectionNumber: string;
  courseCode: string;
  courseTitle: string;
  taId: string;
  taName: string;
  isPrimary: boolean;
  venueId: string;
  venueName: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  isActual: boolean;
  sessionStatus?: SessionStatus | null;
  date?: string | null;
}

export interface FreeVenue {
  id: string;
  name: string;
  venueType: number;
  capacity: number;
  building?: string | null;
  floor?: string | null;
}

export interface StudentScheduleRow {
  sectionId: string;
  sectionNumber: string;
  courseCode: string;
  courseTitle: string;
  venueId: string;
  venueName: string;
  taName: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  isActual: boolean;
  sessionStatus?: SessionStatus | null;
  date?: string | null;
}

export interface LiveCourseRow {
  courseId: string;
  courseCode: string;
  courseTitle: string;
  courseOfferingId: string;
  sectionId: string;
  sectionNumber: string;
  venueId: string;
  venueName: string;
  taId: string;
  taName: string;
  isPrimary: boolean;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  isActual: boolean;
  sessionStatus?: SessionStatus | null;
  date?: string | null;
}

export interface RosterEntry {
  studentId: string;
  name: string;
  email: string;
  universityCode?: string | null;
}

export interface EnrollImportRowError {
  row: number;
  name?: string | null;
  universityCode?: string | null;
  reason: string;
}

export interface EnrollImportResult {
  total: number;
  createdUsers: number;
  enrolled: number;
  skipped: number;
  errors: EnrollImportRowError[];
}

export interface PersonOption {
  id: string;
  name: string;
  email: string;
}

// ===== The student's own view of a section (api/my-sections/{id}) =====

/** A weekly meeting of the section: when and where it meets. */
export interface MySectionSlot {
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  venueName: string;
}

export interface MySectionStaff {
  name: string;
  isPrimary: boolean;
}

/** One session with the caller's own row on it; no other student's data is in this shape. */
export interface MySectionSession {
  id: string;
  weekNumber: number;
  date: string;
  startTime: string;
  endTime: string;
  venueName: string;
  status: SessionStatus;
  myStatus: AttendanceStatus | null;
  isClosed: boolean;
}

export interface MySectionStanding {
  marked: number;
  present: number;
  late: number;
  excused: number;
  absent: number;
  rate: number;
  absencePercent: number;
  level: 'none' | 'warning' | 'denial';
  warningPercent: number;
  denialPercent: number;
  totalSessions: number;
  unmarked: number;
  /** The term's teaching weeks — the denominator behind absencePercent. */
  teachingWeeks: number;
}

export interface MySection {
  sectionId: string;
  sectionNumber: string;
  courseCode: string;
  courseTitle: string;
  slots: MySectionSlot[];
  staff: MySectionStaff[];
  standing: MySectionStanding;
  sessions: MySectionSession[];
}

/** One way a saved slot collides with another, worded by the API for the screen that shows it. */
export interface SlotClash {
  kind: 'venue' | 'ta' | 'student' | string;
  message: string;
}

/** What a slot save answers with: its id and every clash it landed in. */
export interface SlotSaveResult {
  id: string;
  warnings: SlotClash[];
}
