import { HttpClient } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { map } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ApiResponse } from '../../../core/api/api-models';
import { CheckInPreview, CheckInResult } from '../models/attendance.models';

/**
 * The student's side of QR attendance. Separate from AttendanceService because it is a
 * different person on a different device: no permission, just being enrolled in the section.
 */
@Service()
export class CheckInService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiBaseUrl}/api/attendance/check-in`;

  /** What this code opens, and whether this student still has something to do. */
  preview(token: string) {
    return this.http
      .get<ApiResponse<CheckInPreview>>(`${this.base}/${encodeURIComponent(token)}`)
      .pipe(map((res) => res.data));
  }

  /** Confirm attendance. Idempotent: scanning twice answers the same way. */
  submit(token: string) {
    return this.http
      .post<ApiResponse<CheckInResult>>(this.base, { token })
      .pipe(map((res) => res.data));
  }
}
