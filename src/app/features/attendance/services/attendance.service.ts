import { HttpClient } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ApiResponse } from '../../../core/api/api-models';
import { AttendanceRow, AttendanceStatus } from '../models/attendance.models';

@Service()
export class AttendanceService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiBaseUrl}/api/attendance`;

  getSession(sessionId: string): Observable<AttendanceRow[]> {
    return this.http
      .get<ApiResponse<AttendanceRow[]>>(`${this.base}/sessions/${sessionId}`)
      .pipe(map((res) => res.data ?? []));
  }

  mark(
    sessionId: string,
    studentId: string,
    status: AttendanceStatus,
    excusedReason?: string | null,
  ): Observable<unknown> {
    return this.http.post(`${this.base}/mark`, {
      sessionId,
      studentId,
      status,
      excusedReason: excusedReason?.trim() || null,
    });
  }

  markAllPresent(sessionId: string): Observable<number> {
    return this.http
      .post<ApiResponse<{ markedCount: number }>>(
        `${this.base}/sessions/${sessionId}/mark-all-present`,
        {},
      )
      .pipe(map((res) => res.data?.markedCount ?? 0));
  }
}
