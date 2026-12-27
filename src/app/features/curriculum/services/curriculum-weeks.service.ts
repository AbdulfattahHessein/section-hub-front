import { HttpClient, HttpParams } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { map } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ApiResponse } from '../../../core/api/api-models';
import { CurriculumStats, CurriculumWeek, WeekPayload } from '../models/curriculum.models';

@Service()
export class CurriculumWeeksService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiBaseUrl}/api/curriculum-weeks`;

  stats(courseOfferingId?: string) {
    let params = new HttpParams();
    if (courseOfferingId) params = params.set('courseOfferingId', courseOfferingId);
    return this.http
      .get<ApiResponse<CurriculumStats>>(`${this.base}/stats`, { params })
      .pipe(map((res) => res.data));
  }

  list(courseOfferingId?: string, isPublished?: boolean) {
    let params = new HttpParams();
    if (courseOfferingId) params = params.set('courseOfferingId', courseOfferingId);
    if (isPublished !== undefined) params = params.set('isPublished', isPublished);
    return this.http
      .get<ApiResponse<CurriculumWeek[]>>(this.base, { params })
      .pipe(map((res) => res.data));
  }

  /** The reader's own courses, for a student who cannot read the faculty's offering list. */
  myCourses() {
    return this.http
      .get<
        ApiResponse<
          { courseOfferingId: string; courseCode: string; courseTitle: string; termType: number }[]
        >
      >(`${this.base}/my-courses`)
      .pipe(map((res) => res.data));
  }

  /** The term's weeks as the API computes them, including which are holidays or exams. */
  termWeekTypes(termId: string) {
    return this.http
      .get<
        ApiResponse<{ weekNumber: number; isTeaching: boolean }[]>
      >(`${environment.apiBaseUrl}/api/terms/${termId}/weeks`)
      .pipe(map((res) => res.data));
  }

  create(payload: WeekPayload) {
    return this.http.post<ApiResponse>(this.base, payload).pipe(map((res) => res.data.id));
  }

  update(
    id: string,
    weekNumber: number,
    title: string,
    objectives?: string | null,
  ) {
    return this.http.put<void>(`${this.base}/${id}`, { id, weekNumber, title, objectives });
  }

  publish(id: string) {
    return this.http.put<void>(`${this.base}/${id}/publish`, null);
  }

  unpublish(id: string) {
    return this.http.put<void>(`${this.base}/${id}/unpublish`, null);
  }

  delete(id: string) {
    return this.http.delete<void>(`${this.base}/${id}`);
  }
}
