import { HttpClient, HttpParams } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { map } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ApiResponse } from '../../../core/api/api-models';
import { Term, TermPayload, TermWeek, TermWeekType } from '../models/academic.models';
import { TermType } from '../../../shared/models/academic.enums';

@Service()
export class TermsService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiBaseUrl}/api/terms`;

  list(academicYearId?: string, termType?: TermType) {
    let params = new HttpParams();
    if (academicYearId) params = params.set('academicYearId', academicYearId);
    if (termType) params = params.set('termType', termType);
    return this.http.get<ApiResponse<Term[]>>(this.base, { params }).pipe(map((res) => res.data));
  }

  create(payload: TermPayload) {
    return this.http.post<ApiResponse>(this.base, payload).pipe(map((res) => res.data.id));
  }

  update(id: string, payload: Omit<TermPayload, 'academicYearId'>) {
    return this.http.put<void>(`${this.base}/${id}`, { ...payload, id });
  }

  setCurrent(id: string) {
    return this.http.put<void>(`${this.base}/${id}/current`, {});
  }

  /** The term's generated weeks with their type. */
  weeks(termId: string) {
    return this.http
      .get<ApiResponse<TermWeek[]>>(`${this.base}/${termId}/weeks`)
      .pipe(map((res) => res.data));
  }

  /** Mark one week: teaching, practical exam, theory exam, holiday or review. */
  setWeekType(termId: string, weekNumber: number, type: TermWeekType) {
    return this.http.put<void>(`${this.base}/${termId}/weeks/${weekNumber}`, { type });
  }

  delete(id: string) {
    return this.http.delete<void>(`${this.base}/${id}`);
  }
}
