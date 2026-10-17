import { HttpClient, HttpParams } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { map } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ApiResponse } from '../../../core/api/api-models';

/** آخر جلسة أتحضرت — للكارت بط لازمه. */
export interface StaffLastSession {
  courseCode: string;
  sectionNumber: string;
  date: string;
  absentCount: number;
}

/** كاردات الداشبورد (TA/أستاذ) — على مستوى سكاشن التدريس. */
export interface StaffInsights {
  pendingAttendanceCount: number;
  pendingAttendanceSessionId: string | null;
  lastSession: StaffLastSession | null;
  riskStudentsCount: number;
}

/** صف أجندة بيوم محدد — موعد ثابت + الجلسة الفعلية لو منشأة. */
export interface TaAgendaSession {
  id: string;
  status: number;
  venueId: string;
  venueName: string;
  startTime: string;
  endTime: string;
  date: string;
  weekNumber: number;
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
  session: TaAgendaSession | null;
  /** سجل حضري قائي (للطلبة في أجندة الطالب) — null لو لسه مفيش. */
  attendanceStatus: number | null;
}

export interface StudentEnrolledSection {
  sectionId: string;
  sectionNumber: string;
  courseCode: string;
  courseTitle: string;
}

/** محتوى أسبوع سكشن لفتح الصف في الأجندة — null يعني مش متجهز. */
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

/** ملخص حضور الطالب — كاردات داشبورده. */
export interface StudentAttendanceStats {
  marked: number;
  present: number;
  absent: number;
  late: number;
  excused: number;
  rate: number;
  totalSessions: number;
  unmarked: number;
}

export interface StudentDashboard {
  enrolledSectionsCount: number;
  attendance: StudentAttendanceStats;
  mySections: StudentEnrolledSection[];
}

@Service()
export class DashboardService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiBaseUrl}/api/dashboard`;

  /** جل الداشبورد للكاردات (تحضيرات ناقصة/غيبات/طلبة تحت الخطر). */
  staff() {
    return this.http
      .get<ApiResponse<StaffInsights>>(`${this.base}/staff`)
      .pipe(map((res) => res.data));
  }

  /** أجندة اليوم لسكاشني (موعد ثابت + جلسة معدنية لو موجودة). */
  agenda(date: string) {
    let params = new HttpParams().set('date', date);
    return this.http
      .get<ApiResponse<TaAgendaRow[]>>(`${this.base}/agenda`, { params })
      .pipe(map((res) => res.data));
  }

  /** أجندة اليوم لسُكنات الطالب + سجل حضرته (بيانات المستخدم نفسه). */
  studentAgenda(date: string) {
    let params = new HttpParams().set('date', date);
    return this.http
      .get<ApiResponse<TaAgendaRow[]>>(`${this.base}/student/agenda`, { params })
      .pipe(map((res) => res.data));
  }

  /** محتوى أسبوع سكشن (توسيع صف الأجندة) — week = null يعني مش متجهز. */
  weekContent(sectionId: string, weekNumber: number) {
    let params = new HttpParams()
      .set('sectionId', sectionId)
      .set('weekNumber', weekNumber);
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
