import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ApiResponse } from '../../../core/api/api-models';
import { ResourcePayload, TargetAudience, WeekResource } from '../models/curriculum.models';

@Injectable({ providedIn: 'root' })
export class CurriculumResourcesService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiBaseUrl}/api/curriculum-resources`;

  list(curriculumWeekId?: string, targetAudience?: TargetAudience): Observable<WeekResource[]> {
    let params = new HttpParams();
    if (curriculumWeekId) params = params.set('curriculumWeekId', curriculumWeekId);
    if (targetAudience) params = params.set('targetAudience', targetAudience);
    return this.http
      .get<ApiResponse<WeekResource[]>>(this.base, { params })
      .pipe(map((res) => res.data ?? []));
  }

  create(payload: ResourcePayload): Observable<string> {
    return this.http
      .post<ApiResponse<{ id: string }>>(this.base, payload)
      .pipe(map((res) => res.data!.id));
  }

  update(
    id: string,
    payload: Omit<ResourcePayload, 'curriculumWeekId'>,
  ): Observable<unknown> {
    return this.http.put(`${this.base}/${id}`, { ...payload, id });
  }

  delete(id: string): Observable<unknown> {
    return this.http.delete(`${this.base}/${id}`);
  }
}
