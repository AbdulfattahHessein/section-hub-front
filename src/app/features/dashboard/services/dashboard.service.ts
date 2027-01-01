import { HttpClient, HttpParams } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { map } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ApiResponse } from '../../../core/api/api-models';
import { AttendanceStatus } from '../../../shared/models/attendance.enums';

/** Last marked session — for the absences card. */
export interface StaffLastSession {
  courseTitle: string;
  courseCode: string;
  sectionNumber: string;
  date: string;
  absentCount: number;
}

/** Staff dashboard cards (TA/professor) — scoped to teaching sections. */
export interface StaffInsights {
  /** Sessions whose date has passed and whose sheet is still open — the TA's own queue. */
  pendingAttendanceCount: number;
  pendingAttendanceSessionId: string | null;
  pendingAttendanceSessionDate: string | null;
  /** "CS351 — S3" of the oldest session waiting, so the line can name it. */
  pendingAttendanceSessionLabel: string | null;
  /** The whole queue, oldest first, so the card shows what its number counts. */
  pendingAttendanceSessions?: {
    id: string;
    date: string;
    label: string;
    courseTitle: string;
  }[];
  lastSession: StaffLastSession | null;
  riskStudentsCount: number;
  /**
   * How many sections this account teaches in the selected term. Undefined until the API sends
   * it; when it is 0 the dashboard says so instead of showing four different kinds of nothing.
   */
  sectionsCount?: number;
}

/** Agenda row for a specific day — fixed slot plus its actual session when created. */
export interface TaAgendaSession {
  id: string;
  status: number;
  venueId: string;
  venueName: string;
  startTime: string;
  endTime: string;
  date: string;
  weekNumber: number;
  /** Why the session was cancelled or moved — null for a plain schedule. */
  changeReason: string | null;
}

export interface TaAgendaRow {
  sectionId: string;
  courseOfferingId: string;
  termId: string;
  courseCode: string;
  courseTitle: string;
  sectionNumber: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  venueId: string;
  venueName: string;
  weekNumber: number;
  /** True when this date falls outside the term — the slot exists, the term does not. */
  outsideTerm?: boolean;
  session: TaAgendaSession | null;
  /** The student's own attendance record (student agenda) — null when not marked. */
  attendanceStatus: AttendanceStatus | null;
}

export interface StudentEnrolledSection {
  sectionId: string;
  sectionNumber: string;
  courseCode: string;
  courseTitle: string;
}

/** Section week content for agenda-row expansion — null means not prepared yet. */
export interface WeekResourceDto {
  id: string;
  title: string;
  resourceType: number;
  url: string;
  isPublic: boolean;
}

export interface WeekNoticeDto {
  taName: string;
  content: string;
  createdAt: string;
}

export interface WeekDetailDto {
  weekNumber: number;
  title: string;
  objectives: string | null;
  isPublished: boolean;
  resources: WeekResourceDto[];
  notices: WeekNoticeDto[];
}

/** Student attendance summary — their dashboard cards. */
export interface StudentAttendanceStats {
  marked: number;
  present: number;
  absent: number;
  late: number;
  excused: number;
  rate: number;
  totalSessions: number;
  unmarked: number;
  /** Absence share and its level against the configured thresholds. */
  absencePercent: number;
  absenceLevel: 'none' | 'warning' | 'denial';
  /** The term's teaching weeks — the denominator the absence percentage is measured against. */
  teachingWeeks?: number;
}

export interface LatestGrade {
  assessmentItemId: string;
  title: string;
  courseCode: string;
  courseTitle: string;
  score: number | null;
  maxScore: number;
  at: string | null;
}

export interface StudentDashboard {
  enrolledSectionsCount: number;
  attendance: StudentAttendanceStats;
  mySections: StudentEnrolledSection[];
  latestGrades: LatestGrade[];
}

@Service()
export class DashboardService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiBaseUrl}/api/dashboard`;

  /** Dashboard payload for cards (pending marking / absences / at-risk students). */
  staff() {
    return this.http
      .get<ApiResponse<StaffInsights>>(`${this.base}/staff`)
      .pipe(map((res) => res.data));
  }

  /** Day agenda for my teaching sections (fixed slot plus created session). */
  agenda(date: string) {
    let params = new HttpParams().set('date', date);
    return this.http
      .get<ApiResponse<TaAgendaRow[]>>(`${this.base}/agenda`, { params })
      .pipe(map((res) => res.data));
  }

  /** Day agenda for the student's enrolled sections with their attendance record (own data). */
  studentAgenda(date: string) {
    let params = new HttpParams().set('date', date);
    return this.http
      .get<ApiResponse<TaAgendaRow[]>>(`${this.base}/student/agenda`, { params })
      .pipe(map((res) => res.data));
  }

  /** Section week content (agenda-row expansion) — week = null means still empty. */
  weekContent(sectionId: string, weekNumber: number) {
    let params = new HttpParams().set('sectionId', sectionId).set('weekNumber', weekNumber);
    return this.http
      .get<ApiResponse<{ week: WeekDetailDto | null }>>(`${this.base}/week-content`, { params })
      .pipe(map((res) => res.data.week));
  }

  student() {
    return this.http
      .get<ApiResponse<StudentDashboard>>(`${this.base}/student`)
      .pipe(map((res) => res.data));
  }
}
