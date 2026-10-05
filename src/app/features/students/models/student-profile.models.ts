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

export interface ProfileSection {
  sectionId: string;
  sectionNumber: string;
  courseCode: string;
  courseTitle: string;
}

export interface ProfileScheduleItem {
  sessionId: string;
  date: string;
  startTime: string;
  endTime: string;
  venueName: string;
  courseCode: string;
  courseTitle: string;
  sectionNumber: string;
  taName: string;
  status: number;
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

export interface ProfileSectionStat {
  sectionId: string;
  sectionNumber: string;
  courseCode: string;
  courseTitle: string;
  present: number;
  absent: number;
  late: number;
  excused: number;
  rate: number;
}

export interface ProfileStats {
  marked: number;
  present: number;
  absent: number;
  late: number;
  excused: number;
  rate: number;
}

export interface StudentProfile {
  student: ProfileStudent;
  sections: ProfileSection[];
  schedule: ProfileScheduleItem[];
  attendance: ProfileAttendanceItem[];
  stats: ProfileStats;
  bySection: ProfileSectionStat[];
}
