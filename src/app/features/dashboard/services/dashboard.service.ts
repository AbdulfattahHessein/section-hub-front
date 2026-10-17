import { HttpClient, HttpParams } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { map } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ApiResponse } from '../../../core/api/api-models';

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
}

export interface StudentEnrolledSection {
  sectionId: string;
  sectionNumber: string;
  courseCode: string;
  courseTitle: string;
}

export interface StudentDashboard {
  enrolledSectionsCount: number;
  unreadNotificationsCount: number;
  mySections: StudentEnrolledSection[];
}

@Service()
export class DashboardService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiBaseUrl}/api/dashboard`;

  /** أجندة اليوم لسكاشني (موعد ثابت + جلسة معدنية لو موجودة). */
  agenda(date: string) {
    let params = new HttpParams().set('date', date);
    return this.http
      .get<ApiResponse<TaAgendaRow[]>>(`${this.base}/agenda`, { params })
      .pipe(map((res) => res.data));
  }

  student() {
    return this.http
      .get<ApiResponse<StudentDashboard>>(`${this.base}/student`)
      .pipe(map((res) => res.data));
  }
}
