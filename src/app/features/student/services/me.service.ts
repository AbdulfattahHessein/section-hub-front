import { HttpClient, HttpParams } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { map } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ApiResponse } from '../../../core/api/api-models';
import { AbsenceWatch } from '../../attendance/models/attendance.models';
import { StudentDashboard, TaAgendaRow } from '../../dashboard/services/dashboard.service';

/** One of the student's courses, as the student-scoped endpoint reports it. */
export interface MyGradeItem {
  assessmentItemId: string;
  title: string;
  maxScore: number;
  score: number | null;
}

export interface MyGradeBonus {
  id: string;
  points: number;
  reason: string;
  awardedAt: string;
}

export interface MyCourseGrades {
  courseOfferingId: string;
  courseCode: string;
  courseTitle: string;
  yearWorkMaxScore: number;
  items: MyGradeItem[];
  bonuses: MyGradeBonus[];
  rawTotal: number;
  cappedTotal: number;
  isCapped: boolean;
}

/** One section the student sits in, with the course it belongs to. */
export interface MySection {
  sectionId: string;
  courseOfferingId: string;
  sectionNumber: string;
  courseCode: string;
  courseTitle: string;
  taName?: string | null;
}

/** A file or link published on one week of a course. */
export interface MyWeekResource {
  id: string;
  title: string;
  resourceType: number;
  url: string;
  isPublic: boolean;
}

/** A notice the section received on that week — the newest three only. */
export interface MyWeekNotice {
  taName: string;
  content: string;
  createdAt: string;
}

/** One week of a course's content, as the student-scoped endpoint reports it. */
export interface MyWeekContent {
  weekNumber: number;
  title: string;
  objectives: string | null;
  isPublished: boolean;
  resources: MyWeekResource[];
  notices: MyWeekNotice[];
}

/**
 * One notice posted to one of my sections. The week fields are null when the TA posted a
 * general announcement that belongs to the whole section rather than to one week.
 */
export interface MyNotice {
  id: string;
  sectionId: string;
  sectionNumber: string;
  courseCode: string;
  courseTitle: string;
  curriculumWeekId: string | null;
  weekNumber: number | null;
  taName: string;
  content: string;
  createdAt: string;
}

/** One day of the student's week, with the rows that meet on it. */
export interface MyTimetableDay {
  date: string;
  rows: TaAgendaRow[];
}

/** The student's own week: the coming seven days, day by day. */
export interface MyTimetable {
  start: string;
  end: string;
  days: MyTimetableDay[];
}

/**
 * The student-scoped reads (/api/me/*). The policy behind them checks the account type, not a
 * permission, so a student gets their own rows and a staff account gets 403 — the page never
 * has to narrow a faculty-wide answer down to one person.
 */
@Service()
export class MeService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiBaseUrl}/api/me`;

  grades() {
    return this.http
      .get<ApiResponse<MyCourseGrades[]>>(`${this.base}/grades`)
      .pipe(map((res) => res.data));
  }

  sections() {
    return this.http
      .get<ApiResponse<MySection[]>>(`${this.base}/sections`)
      .pipe(map((res) => res.data));
  }

  /** The home cards: enrolment count, attendance summary and the latest scored items. */
  dashboard() {
    return this.http
      .get<ApiResponse<StudentDashboard>>(`${this.base}/dashboard`)
      .pipe(map((res) => res.data));
  }

  /** My own absence standing, one row per section (the warning banner reads this). */
  attendance() {
    return this.http
      .get<ApiResponse<AbsenceWatch>>(`${this.base}/attendance`)
      .pipe(map((res) => res.data));
  }

  /** One day of my own agenda: my sections' slots and my attendance record on each. */
  agenda(date: string) {
    const params = new HttpParams().set('date', date);
    return this.http
      .get<ApiResponse<TaAgendaRow[]>>(`${this.base}/agenda`, { params })
      .pipe(map((res) => res.data));
  }

  /** My whole week in one call, day by day, starting today. */
  timetable(start?: string) {
    let params = new HttpParams();
    if (start) params = params.set('start', start);
    return this.http
      .get<ApiResponse<MyTimetable>>(`${this.base}/timetable`, { params })
      .pipe(map((res) => res.data));
  }

  /** Every notice my own sections received, newest first — general ones included. */
  notices(limit = 50) {
    const params = new HttpParams().set('limit', limit);
    return this.http
      .get<ApiResponse<MyNotice[]>>(`${this.base}/notices`, { params })
      .pipe(map((res) => res.data));
  }

  /** One week of one of my sections' courses — null when nothing is published for it. */
  weekContent(sectionId: string, weekNumber: number) {
    const params = new HttpParams().set('sectionId', sectionId).set('weekNumber', weekNumber);
    return this.http
      .get<ApiResponse<{ week: MyWeekContent | null }>>(`${this.base}/week-content`, { params })
      .pipe(map((res) => res.data.week));
  }
}
