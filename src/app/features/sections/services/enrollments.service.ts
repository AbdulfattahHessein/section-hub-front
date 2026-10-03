import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ApiResponse } from '../../../core/api/api-models';
import { RosterEntry } from '../models/section.models';

@Injectable({ providedIn: 'root' })
export class EnrollmentsService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiBaseUrl}/api/sections`;

  roster(sectionId: string): Observable<RosterEntry[]> {
    return this.http
      .get<ApiResponse<RosterEntry[]>>(`${this.base}/${sectionId}/enrollments`)
      .pipe(map((res) => res.data ?? []));
  }

  enroll(sectionId: string, studentIds: string[]): Observable<{ enrolledCount: number; skippedCount: number }> {
    return this.http
      .post<ApiResponse<{ enrolledCount: number; skippedCount: number }>>(
        `${this.base}/${sectionId}/enrollments`,
        { sectionId, studentIds },
      )
      .pipe(map((res) => res.data!));
  }

  unenroll(sectionId: string, studentId: string): Observable<unknown> {
    return this.http.delete(`${this.base}/${sectionId}/enrollments/${studentId}`);
  }
}
