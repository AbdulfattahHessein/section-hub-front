import { HttpClient, HttpContext } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { map } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ApiResponse } from '../../../core/api/api-models';
import { SILENT_ERROR } from '../../../core/http/silent-error';
import { CheckInPreview, CheckInResult } from '../models/attendance.models';

/**
 * The student's side of QR attendance. Separate from AttendanceService because it is a
 * different person on a different device: no permission, just being enrolled in the section.
 */
@Service()
export class CheckInService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiBaseUrl}/api/attendance/check-in`;

  /** The page prints every failure in its own box, so the interceptor stays quiet. */
  private readonly quiet = { context: new HttpContext().set(SILENT_ERROR, true) };

  /** What this code opens, and whether this student still has something to do. */
  preview(token: string) {
    return this.http
      .get<ApiResponse<CheckInPreview>>(`${this.base}/${encodeURIComponent(token)}`, this.quiet)
      .pipe(map((res) => res.data));
  }

  /** Confirm attendance. Idempotent: scanning twice answers the same way. */
  submit(token: string) {
    return this.http
      .post<ApiResponse<CheckInResult>>(this.base, { token }, this.quiet)
      .pipe(map((res) => res.data));
  }
}
