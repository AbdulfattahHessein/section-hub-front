import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ApiResponse } from '../../../core/api/api-models';
import { Term, TermPayload, TermType } from '../models/academic.models';

@Injectable({ providedIn: 'root' })
export class TermsService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiBaseUrl}/api/terms`;

  list(academicYearId?: string, termType?: TermType): Observable<Term[]> {
    let params = new HttpParams();
    if (academicYearId) params = params.set('academicYearId', academicYearId);
    if (termType) params = params.set('termType', termType);
    return this.http
      .get<ApiResponse<Term[]>>(this.base, { params })
      .pipe(map((res) => res.data ?? []));
  }

  create(payload: TermPayload): Observable<string> {
    return this.http
      .post<ApiResponse<{ id: string }>>(this.base, payload)
      .pipe(map((res) => res.data!.id));
  }

  update(id: string, payload: Omit<TermPayload, 'academicYearId'>): Observable<unknown> {
    return this.http.put(`${this.base}/${id}`, { ...payload, id });
  }

  setCurrent(id: string): Observable<unknown> {
    return this.http.put(`${this.base}/${id}/current`, {});
  }

  delete(id: string): Observable<unknown> {
    return this.http.delete(`${this.base}/${id}`);
  }
}
