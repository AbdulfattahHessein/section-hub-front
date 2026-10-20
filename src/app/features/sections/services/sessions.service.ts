import { HttpClient, HttpParams } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { map } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ApiResponse } from '../../../core/api/api-models';
import { Session, SessionStats } from '../models/section.models';
import { SessionStatus } from '../../../shared/models/sections.enums';

export interface CreateSessionPayload {
  sectionId: string;
  weekNumber: number;
  venueId?: string | null;
  date: string;
  startTime?: string | null;
  endTime?: string | null;
}

export interface MakeupPayload {
  sectionId: string;
  weekNumber: number;
  venueId: string;
  date: string;
  startTime: string;
  endTime: string;
  changeReason: string;
  /** The session being compensated, when the TA started from that row. */
  makeupForSessionId?: string | null;
}

@Service()
export class SessionsService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiBaseUrl}/api/sessions`;

  get(id: string) {
    return this.http.get<ApiResponse<Session>>(`${this.base}/${id}`).pipe(map((res) => res.data));
  }

  stats(sectionId?: string) {
    let params = new HttpParams();
    if (sectionId) params = params.set('sectionId', sectionId);
    return this.http
      .get<ApiResponse<SessionStats>>(`${this.base}/stats`, { params })
      .pipe(map((res) => res.data));
  }

  list(sectionId?: string, weekNumber?: number, status?: SessionStatus, termId?: string) {
    let params = new HttpParams();
    if (sectionId) params = params.set('sectionId', sectionId);
    if (weekNumber) params = params.set('weekNumber', weekNumber);
    if (status) params = params.set('status', status);
    if (termId) params = params.set('termId', termId);
    return this.http
      .get<ApiResponse<Session[]>>(this.base, { params })
      .pipe(map((res) => res.data));
  }

  create(payload: CreateSessionPayload) {
    return this.http.post<ApiResponse>(this.base, payload).pipe(map((res) => res.data.id));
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
  ) {
    return this.http.put<void>(`${this.base}/${id}`, { ...payload, id });
  }

  makeup(payload: MakeupPayload) {
    return this.http
      .post<ApiResponse>(`${this.base}/makeup`, payload)
      .pipe(map((res) => res.data.id));
  }

  substitute(id: string, substituteTA_Id: string, changeReason: string) {
    return this.http.put<void>(`${this.base}/${id}/substitute`, {
      id,
      substituteTA_Id,
      changeReason,
    });
  }

  delete(id: string) {
    return this.http.delete<void>(`${this.base}/${id}`);
  }
}
