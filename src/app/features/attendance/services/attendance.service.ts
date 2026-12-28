import { HttpClient } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { map } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ApiResponse } from '../../../core/api/api-models';
import {
  AbsenceWatch,
  AttendanceRow,
  AttendanceSettings,
  CheckInCodeState,
  FlaggedStudents,
} from '../models/attendance.models';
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

  /**
   * The whole sheet as a file: PDF for printing, Excel for the TA's records. The server
   * renders it (Arabic/RTL layout), so what is printed is exactly what the sheet holds.
   */
  downloadReport(sessionId: string, format: 'pdf' | 'xlsx') {
    return this.http.get(`${this.base}/sessions/${sessionId}/report.${format}`, {
      observe: 'response',
      responseType: 'blob',
    });
  }

  /**
   * The section's whole-term sheet: one row per student, one column per session held. Rendered by
   * the server like the session sheet, so the paper and the screen cannot disagree.
   */
  downloadSectionSheet(sectionId: string, format: 'pdf' | 'xlsx') {
    return this.http.get(`${this.base}/sections/${sectionId}/sheet.${format}`, {
      observe: 'response',
      responseType: 'blob',
    });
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

  /** Opens QR check-in for the session, retiring any code that was live before. */
  openCheckIn(sessionId: string) {
    return this.http
      .post<ApiResponse<CheckInCodeState>>(
        `${this.base}/sessions/${sessionId}/check-in-code`,
        {},
      )
      .pipe(map((res) => res.data));
  }

  /** The code the session already has, so a reload keeps the QR on screen. */
  getCheckIn(sessionId: string) {
    return this.http
      .get<ApiResponse<CheckInCodeState>>(`${this.base}/sessions/${sessionId}/check-in-code`)
      .pipe(map((res) => res.data));
  }

  /** Stops or restarts the rotation of the live code. */
  setRotationPaused(sessionId: string, paused: boolean) {
    return this.http.post(`${this.base}/sessions/${sessionId}/check-in-code/rotation`, { paused });
  }

  /** Ends QR check-in. Rows already confirmed stay on the sheet. */
  closeCheckIn(sessionId: string) {
    return this.http.delete(`${this.base}/sessions/${sessionId}/check-in-code`);
  }

  /** My own absence standing, one row per section (student's own data). */
  absenceWatch() {
    return this.http
      .get<ApiResponse<AbsenceWatch>>(`${this.base}/absence-watch`)
      .pipe(map((res) => res.data));
  }

  /** Students at or past the absence line in the sections I teach. */
  /** The flagged list as a file: PDF to print, Excel to keep. Scoped by the server. */
  downloadAbsenceReport(format: 'pdf' | 'xlsx' | 'csv') {
    return this.http.get(`${this.base}/absence-watch/report.${format}`, {
      observe: 'response',
      responseType: 'blob',
    });
  }

  flaggedStudents(facultyWide = false) {
    return this.http
      .get<ApiResponse<FlaggedStudents>>(`${this.base}/absence-watch/students`, {
        params: facultyWide ? { facultyWide: true } : {},
      })
      .pipe(map((res) => res.data));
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
