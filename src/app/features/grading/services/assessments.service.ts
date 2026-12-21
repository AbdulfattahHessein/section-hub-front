import { HttpClient, HttpParams } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { map } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ApiResponse } from '../../../core/api/api-models';
import { AssessmentItem, AssessmentPayload } from '../models/grading.models';

@Service()
export class AssessmentsService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiBaseUrl}/api/assessment-items`;

  list(courseOfferingId?: string) {
    let params = new HttpParams();
    if (courseOfferingId) params = params.set('courseOfferingId', courseOfferingId);
    return this.http
      .get<ApiResponse<AssessmentItem[]>>(this.base, { params })
      .pipe(map((res) => res.data));
  }

  get(id: string) {
    return this.http
      .get<ApiResponse<AssessmentItem>>(`${this.base}/${id}`)
      .pipe(map((res) => res.data));
  }

  create(payload: AssessmentPayload) {
    return this.http.post<ApiResponse>(this.base, payload).pipe(map((res) => res.data.id));
  }

  update(
    id: string,
    title: string,
    maxScore: number,
    curriculumWeekId: string | null,
  ) {
    return this.http.put<void>(`${this.base}/${id}`, { id, title, maxScore, curriculumWeekId });
  }

  delete(id: string) {
    return this.http.delete<void>(`${this.base}/${id}`);
  }
}
