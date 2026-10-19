import { HttpClient } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { map } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ApiResponse } from '../../../core/api/api-models';
import { AttendanceRow } from '../models/attendance.models';
import { AttendanceStatus } from '../../../shared/models/attendance.enums';

@Service()
export class AttendanceService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiBaseUrl}/api/attendance`;

  getSession(sessionId: string) {
    return this.http
      .get<ApiResponse<AttendanceRow[]>>(`${this.base}/sessions/${sessionId}`)
      .pipe(map((res) => res.data));
  }

  mark(
    sessionId: string,
    studentId: string,
    status: AttendanceStatus,
    excusedReason?: string | null,
  ) {
    return this.http.post(`${this.base}/mark`, {
      sessionId,
      studentId,
      status,
      excusedReason: excusedReason?.trim() || null,
    });
  }

  markAllPresent(sessionId: string) {
    return this.http
      .post<ApiResponse<{ markedCount: number }>>(
        `${this.base}/sessions/${sessionId}/mark-all-present`,
        {},
      )
      .pipe(map((res) => res.data.markedCount));
  }
}
