import { HttpClient, HttpParams } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { map } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ApiResponse } from '../../../core/api/api-models';
import { AcademicYear, AcademicYearPayload, AcademicYearStats } from '../models/academic.models';

@Service()
export class AcademicYearsService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiBaseUrl}/api/academic-years`;

  stats() {
    return this.http
      .get<ApiResponse<AcademicYearStats>>(`${this.base}/stats`)
      .pipe(map((res) => res.data));
  }

  list(
    searchTerm?: string,
    filter?: { isActive?: boolean; isArchived?: boolean },
  ) {
    let params = new HttpParams();
    if (searchTerm?.trim()) params = params.set('searchTerm', searchTerm.trim());
    if (filter?.isActive !== undefined) params = params.set('isActive', String(filter.isActive));
    if (filter?.isArchived !== undefined)
      params = params.set('isArchived', String(filter.isArchived));
    return this.http
      .get<ApiResponse<AcademicYear[]>>(this.base, { params })
      .pipe(map((res) => res.data));
  }

  create(payload: AcademicYearPayload) {
    return this.http.post<ApiResponse>(this.base, payload).pipe(map((res) => res.data.id));
  }

  update(id: string, payload: AcademicYearPayload) {
    return this.http.put<void>(`${this.base}/${id}`, { ...payload, id });
  }

  setActive(id: string) {
    return this.http.put<void>(`${this.base}/${id}/active`, {});
  }

  archive(id: string) {
    return this.http.put<void>(`${this.base}/${id}/archive`, null);
  }

  unarchive(id: string) {
    return this.http.put<void>(`${this.base}/${id}/unarchive`, null);
  }
}
