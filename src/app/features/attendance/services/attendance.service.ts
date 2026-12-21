import { HttpClient } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { map } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ApiResponse } from '../../../core/api/api-models';
import { AttendanceRow, AttendanceSettings } from '../models/attendance.models';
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

  /** The whole sheet in one request: only the rows the TA actually changed. */
  saveSheet(
    sessionId: string,
    marks: { studentId: string; status: AttendanceStatus; excusedReason: string | null }[],
  ) {
    return this.http
      .post<ApiResponse<{ saved: number }>>(`${this.base}/sessions/${sessionId}/marks`, {
        marks,
      })
      .pipe(map((res) => res.data.saved));
  }

  /** Sign the sheet off: no mark moves afterwards until it is reopened. */
  closeSession(sessionId: string) {
    return this.http.post(`${this.base}/sessions/${sessionId}/close`, {});
  }

  /** Reopen a signed-off sheet. The reason is mandatory and stays with the session. */
  reopenSession(sessionId: string, reason: string) {
    return this.http.post(`${this.base}/sessions/${sessionId}/reopen`, { reason: reason.trim() });
  }

  markAllPresent(sessionId: string) {
    return this.http
      .post<ApiResponse<{ markedCount: number }>>(
        `${this.base}/sessions/${sessionId}/mark-all-present`,
        {},
      )
      .pipe(map((res) => res.data.markedCount));
  }

  /** The absence thresholds (admin-only endpoint). */
  getSettings() {
    return this.http
      .get<ApiResponse<AttendanceSettings>>(`${this.base}/settings`)
      .pipe(map((res) => res.data));
  }

  updateSettings(settings: AttendanceSettings) {
    return this.http.put<void>(`${this.base}/settings`, settings);
  }
}
