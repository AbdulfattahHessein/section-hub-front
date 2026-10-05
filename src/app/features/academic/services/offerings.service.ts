import { HttpClient, HttpParams } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ApiResponse } from '../../../core/api/api-models';
import { Offering, OfferingPayload } from '../models/academic.models';

export interface OfferingsFilter {
  termId?: string;
  courseId?: string;
  academicYearId?: string;
}

@Service()
export class OfferingsService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiBaseUrl}/api/offerings`;

  list(filter: OfferingsFilter = {}): Observable<Offering[]> {
    let params = new HttpParams();
    if (filter.termId) params = params.set('termId', filter.termId);
    if (filter.courseId) params = params.set('courseId', filter.courseId);
    if (filter.academicYearId) params = params.set('academicYearId', filter.academicYearId);
    return this.http
      .get<ApiResponse<Offering[]>>(this.base, { params })
      .pipe(map((res) => res.data ?? []));
  }

  create(payload: OfferingPayload): Observable<string> {
    return this.http
      .post<ApiResponse<{ id: string }>>(this.base, payload)
      .pipe(map((res) => res.data!.id));
  }

  update(id: string, leadInstructorId: string, yearWorkMaxScore: number): Observable<unknown> {
    return this.http.put(`${this.base}/${id}`, { id, leadInstructorId, yearWorkMaxScore });
  }

  updateScore(id: string, yearWorkMaxScore: number): Observable<unknown> {
    return this.http.put(`${this.base}/${id}/year-work-max-score`, { yearWorkMaxScore });
  }

  delete(id: string): Observable<unknown> {
    return this.http.delete(`${this.base}/${id}`);
  }
}
