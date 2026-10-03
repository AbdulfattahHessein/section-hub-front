import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ApiResponse } from '../../../core/api/api-models';
import { AcademicYear, AcademicYearPayload } from '../models/academic.models';

@Injectable({ providedIn: 'root' })
export class AcademicYearsService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiBaseUrl}/api/academic-years`;

  list(searchTerm?: string): Observable<AcademicYear[]> {
    let params = new HttpParams();
    if (searchTerm?.trim()) params = params.set('searchTerm', searchTerm.trim());
    return this.http
      .get<ApiResponse<AcademicYear[]>>(this.base, { params })
      .pipe(map((res) => res.data ?? []));
  }

  create(payload: AcademicYearPayload): Observable<string> {
    return this.http
      .post<ApiResponse<{ id: string }>>(this.base, payload)
      .pipe(map((res) => res.data!.id));
  }

  update(id: string, payload: AcademicYearPayload): Observable<unknown> {
    return this.http.put(`${this.base}/${id}`, { ...payload, id });
  }

  setActive(id: string): Observable<unknown> {
    return this.http.put(`${this.base}/${id}/active`, {});
  }

  archive(id: string): Observable<unknown> {
    return this.http.put(`${this.base}/${id}/archive`, null);
  }

  unarchive(id: string): Observable<unknown> {
    return this.http.put(`${this.base}/${id}/unarchive`, null);
  }
}
