export enum AttendanceStatus {
  Present = 1,
  Absent = 2,
  Late = 3,
  Excused = 4,
}

export interface ProfileStudent {
  id: string;
  name: string;
  email: string;
  universityCode?: string | null;
  isActive: boolean;
}

export interface ProfileSectionStat {
  sectionId: string;
  sectionNumber: string;
  courseCode: string;
  courseTitle: string;
  taName?: string | null;
  marked: number;
  present: number;
  absent: number;
  late: number;
  excused: number;
  rate: number;
  totalSessions: number;
  unmarked: number;
}

export interface ProfileStats {
  marked: number;
  present: number;
  absent: number;
  late: number;
  excused: number;
  rate: number;
  totalSessions: number;
  unmarked: number;
}

export interface ProfileSummary {
  student: ProfileStudent;
  stats: ProfileStats;
  sections: ProfileSectionStat[];
}

export interface ProfileAttendanceItem {
  sessionId: string;
  sectionId: string;
  date: string;
  courseCode: string;
  courseTitle: string;
  sectionNumber: string;
  status: number;
  isGuest: boolean;
  excusedReason?: string | null;
}

export interface ProfileScheduleSlot {
  id: string;
  sectionId: string;
  sectionNumber: string;
  courseCode: string;
  courseTitle: string;
  venueId: string;
  venueName: string;
  taName?: string | null;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
}

export interface ProfileGradeRow {
  courseOfferingId: string;
  courseCode: string;
  courseTitle: string;
  sectionNumbers: string[];
  earned: number;
  bonus: number;
  rawTotal: number;
  cappedTotal: number;
  maxScore: number;
  isCapped: boolean;
}
