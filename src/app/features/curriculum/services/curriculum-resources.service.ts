import { HttpClient, HttpParams } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { map } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ApiResponse } from '../../../core/api/api-models';
import { ResourcePayload, TargetAudience, WeekResource } from '../models/curriculum.models';

@Service()
export class CurriculumResourcesService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiBaseUrl}/api/curriculum-resources`;

  list(curriculumWeekId?: string, targetAudience?: TargetAudience) {
    let params = new HttpParams();
    if (curriculumWeekId) params = params.set('curriculumWeekId', curriculumWeekId);
    if (targetAudience) params = params.set('targetAudience', targetAudience);
    return this.http
      .get<ApiResponse<WeekResource[]>>(this.base, { params })
      .pipe(map((res) => res.data));
  }

  create(payload: ResourcePayload) {
    return this.http.post<ApiResponse>(this.base, payload).pipe(map((res) => res.data.id));
  }

  update(id: string, payload: Omit<ResourcePayload, 'curriculumWeekId'>) {
    return this.http.put<void>(`${this.base}/${id}`, { ...payload, id });
  }

  delete(id: string) {
    return this.http.delete<void>(`${this.base}/${id}`);
  }
}
