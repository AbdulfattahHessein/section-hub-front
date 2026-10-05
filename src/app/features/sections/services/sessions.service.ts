import { HttpClient, HttpParams } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ApiResponse } from '../../../core/api/api-models';
import { Session, SessionStatus } from '../models/section.models';

export interface CreateSessionPayload {
  sectionId: string;
  weekNumber: number;
  venueId?: string | null;
  date: string;
  startTime?: string | null;
  endTime?: string | null;
  effectiveTA_Id?: string | null;
}

export interface MakeupPayload {
  sectionId: string;
  weekNumber: number;
  venueId: string;
  date: string;
  startTime: string;
  endTime: string;
  effectiveTA_Id?: string | null;
  changeReason: string;
}

@Service()
export class SessionsService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiBaseUrl}/api/sessions`;

  get(id: string): Observable<Session> {
    return this.http.get<ApiResponse<Session>>(`${this.base}/${id}`).pipe(map((res) => res.data!));
  }

  list(
    sectionId?: string,
    weekNumber?: number,
    status?: SessionStatus,
    termId?: string,
  ): Observable<Session[]> {
    let params = new HttpParams();
    if (sectionId) params = params.set('sectionId', sectionId);
    if (weekNumber) params = params.set('weekNumber', weekNumber);
    if (status) params = params.set('status', status);
    if (termId) params = params.set('termId', termId);
    return this.http
      .get<ApiResponse<Session[]>>(this.base, { params })
      .pipe(map((res) => res.data ?? []));
  }

  create(payload: CreateSessionPayload): Observable<string> {
    return this.http
      .post<ApiResponse<{ id: string }>>(this.base, payload)
      .pipe(map((res) => res.data!.id));
  }

  update(
    id: string,
    payload: {
      venueId: string;
      date: string;
      startTime: string;
      endTime: string;
      status: SessionStatus;
      changeReason?: string | null;
    },
  ): Observable<unknown> {
    return this.http.put(`${this.base}/${id}`, { ...payload, id });
  }

  makeup(payload: MakeupPayload): Observable<string> {
    return this.http
      .post<ApiResponse<{ id: string }>>(`${this.base}/makeup`, payload)
      .pipe(map((res) => res.data!.id));
  }

  substitute(id: string, substituteTA_Id: string, changeReason: string): Observable<unknown> {
    return this.http.put(`${this.base}/${id}/substitute`, {
      id,
      substituteTA_Id,
      changeReason,
    });
  }

  delete(id: string): Observable<unknown> {
    return this.http.delete(`${this.base}/${id}`);
  }
}
