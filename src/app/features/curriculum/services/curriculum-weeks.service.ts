import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ApiResponse } from '../../../core/api/api-models';
import { CurriculumWeek, WeekPayload } from '../models/curriculum.models';

@Injectable({ providedIn: 'root' })
export class CurriculumWeeksService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiBaseUrl}/api/curriculum-weeks`;

  list(courseOfferingId?: string, isPublished?: boolean): Observable<CurriculumWeek[]> {
    let params = new HttpParams();
    if (courseOfferingId) params = params.set('courseOfferingId', courseOfferingId);
    if (isPublished !== undefined) params = params.set('isPublished', isPublished);
    return this.http
      .get<ApiResponse<CurriculumWeek[]>>(this.base, { params })
      .pipe(map((res) => res.data ?? []));
  }

  create(payload: WeekPayload): Observable<string> {
    return this.http
      .post<ApiResponse<{ id: string }>>(this.base, payload)
      .pipe(map((res) => res.data!.id));
  }

  update(id: string, weekNumber: number, title: string, objectives?: string | null): Observable<unknown> {
    return this.http.put(`${this.base}/${id}`, { id, weekNumber, title, objectives });
  }

  publish(id: string): Observable<unknown> {
    return this.http.put(`${this.base}/${id}/publish`, null);
  }

  unpublish(id: string): Observable<unknown> {
    return this.http.put(`${this.base}/${id}/unpublish`, null);
  }

  delete(id: string): Observable<unknown> {
    return this.http.delete(`${this.base}/${id}`);
  }
}
