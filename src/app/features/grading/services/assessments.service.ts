import { HttpClient, HttpParams } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ApiResponse } from '../../../core/api/api-models';
import { AssessmentItem, AssessmentPayload } from '../models/grading.models';

@Service()
export class AssessmentsService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiBaseUrl}/api/assessment-items`;

  list(courseOfferingId?: string): Observable<AssessmentItem[]> {
    let params = new HttpParams();
    if (courseOfferingId) params = params.set('courseOfferingId', courseOfferingId);
    return this.http
      .get<ApiResponse<AssessmentItem[]>>(this.base, { params })
      .pipe(map((res) => res.data ?? []));
  }

  create(payload: AssessmentPayload): Observable<string> {
    return this.http
      .post<ApiResponse<{ id: string }>>(this.base, payload)
      .pipe(map((res) => res.data!.id));
  }

  update(id: string, title: string, maxScore: number, curriculumWeekId: string | null): Observable<unknown> {
    return this.http.put(`${this.base}/${id}`, { id, title, maxScore, curriculumWeekId });
  }

  delete(id: string): Observable<unknown> {
    return this.http.delete(`${this.base}/${id}`);
  }
}
