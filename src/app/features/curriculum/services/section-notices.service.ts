import { HttpClient, HttpParams } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ApiResponse } from '../../../core/api/api-models';
import { SectionNotice } from '../models/curriculum.models';

@Service()
export class SectionNoticesService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiBaseUrl}/api/section-notices`;

  list(sectionId?: string, curriculumWeekId?: string): Observable<SectionNotice[]> {
    let params = new HttpParams();
    if (sectionId) params = params.set('sectionId', sectionId);
    if (curriculumWeekId) params = params.set('curriculumWeekId', curriculumWeekId);
    return this.http
      .get<ApiResponse<SectionNotice[]>>(this.base, { params })
      .pipe(map((res) => res.data ?? []));
  }

  create(sectionIds: string[], curriculumWeekId: string, content: string): Observable<number> {
    return this.http
      .post<ApiResponse<{ createdCount: number }>>(this.base, {
        sectionIds,
        curriculumWeekId,
        content,
      })
      .pipe(map((res) => res.data?.createdCount ?? 0));
  }

  update(id: string, content: string): Observable<unknown> {
    return this.http.put(`${this.base}/${id}`, { id, content });
  }

  delete(id: string): Observable<unknown> {
    return this.http.delete(`${this.base}/${id}`);
  }
}
