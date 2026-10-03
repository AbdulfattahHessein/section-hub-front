import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ApiResponse } from '../../../core/api/api-models';
import { CalendarException, CalendarExceptionScope } from '../models/section.models';

@Injectable({ providedIn: 'root' })
export class CalendarService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiBaseUrl}/api/calendar-exceptions`;

  list(termId?: string): Observable<CalendarException[]> {
    let params = new HttpParams();
    if (termId) params = params.set('termId', termId);
    return this.http
      .get<ApiResponse<CalendarException[]>>(this.base, { params })
      .pipe(map((res) => res.data ?? []));
  }

  create(termId: string, date: string, reason: string, scope: CalendarExceptionScope): Observable<string> {
    return this.http
      .post<ApiResponse<{ id: string }>>(this.base, { termId, date, reason, scope })
      .pipe(map((res) => res.data!.id));
  }

  delete(id: string): Observable<unknown> {
    return this.http.delete(`${this.base}/${id}`);
  }
}
