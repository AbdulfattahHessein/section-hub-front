export enum SessionStatus {
  Scheduled = 1,
  Rescheduled = 2,
  Cancelled = 3,
  CancelledDueToHoliday = 4,
  Makeup = 5,
  Completed = 6,
}

export enum CalendarExceptionScope {
  FullDay = 1,
  PartialDay = 2,
}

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
  sectionNumber: string;
  maxCapacity: number;
  staff: SectionStaffMember[];
  slots: SectionSlotBrief[];
  scheduleSlotsCount: number;
}

export interface SectionPayload {
  courseOfferingId: string;
  sectionNumber: string;
  maxCapacity: number;
}

export interface Slot {
  id: string;
  sectionId: string;
  sectionNumber: string;
  courseCode: string;
  courseTitle: string;
  venueId: string;
  venueName: string;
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
  sectionNumber: string;
  courseCode: string;
  courseTitle: string;
  weekNumber: number;
  venueId: string;
  venueName: string;
  date: string;
  startTime: string;
  endTime: string;
  effectiveTA_Id: string;
  effectiveTA_Name: string;
  status: SessionStatus;
  changeReason?: string | null;
}

export interface CalendarException {
  id: string;
  termId: string;
  date: string;
  reason: string;
  scope: CalendarExceptionScope;
}

export interface RosterEntry {
  studentId: string;
  name: string;
  email: string;
  universityCode?: string | null;
}

export interface PersonOption {
  id: string;
  name: string;
  email: string;
}
