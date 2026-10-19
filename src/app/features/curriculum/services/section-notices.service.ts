import { HttpClient, HttpParams } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { map } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ApiResponse } from '../../../core/api/api-models';
import { SectionNotice } from '../models/curriculum.models';

/**
 * Section notices: one announcement per section, optionally tied to a curriculum week.
 * The API serves them from its Sections module, but the screen that creates and shows
 * them is the curriculum week list, so the client lives with that screen instead of in
 * features/sections — moving it there would make curriculum import another feature.
 */
@Service()
export class SectionNoticesService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiBaseUrl}/api/section-notices`;

  list(sectionId?: string, curriculumWeekId?: string) {
    let params = new HttpParams();
    if (sectionId) params = params.set('sectionId', sectionId);
    if (curriculumWeekId) params = params.set('curriculumWeekId', curriculumWeekId);
    return this.http
      .get<ApiResponse<SectionNotice[]>>(this.base, { params })
      .pipe(map((res) => res.data));
  }

  create(sectionIds: string[], curriculumWeekId: string, content: string) {
    return this.http
      .post<ApiResponse<{ createdCount: number }>>(this.base, {
        sectionIds,
        curriculumWeekId,
        content,
      })
      .pipe(map((res) => res.data.createdCount));
  }

  update(id: string, content: string) {
    return this.http.put<void>(`${this.base}/${id}`, { id, content });
  }

  delete(id: string) {
    return this.http.delete<void>(`${this.base}/${id}`);
  }
}
