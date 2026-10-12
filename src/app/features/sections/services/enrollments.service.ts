import { HttpClient } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { map } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ApiResponse } from '../../../core/api/api-models';
import { EnrollImportResult, RosterEntry } from '../models/section.models';

@Service()
export class EnrollmentsService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiBaseUrl}/api/sections`;

  roster(sectionId: string) {
    return this.http
      .get<ApiResponse<RosterEntry[]>>(`${this.base}/${sectionId}/enrollments`)
      .pipe(map((res) => res.data));
  }

  enroll(
    sectionId: string,
    studentIds: string[],
  ) {
    return this.http
      .post<ApiResponse<{ enrolledCount: number; skippedCount: number }>>(
        `${this.base}/${sectionId}/enrollments`,
        { sectionId, studentIds },
      )
      .pipe(map((res) => res.data));
  }

  unenroll(sectionId: string, studentId: string) {
    return this.http.delete<void>(`${this.base}/${sectionId}/enrollments/${studentId}`);
  }

  importEnrollments(sectionId: string, file: File) {
    const form = new FormData();
    form.append('file', file, file.name);
    return this.http
      .post<ApiResponse<EnrollImportResult>>(`${this.base}/${sectionId}/enrollments/import`, form)
      .pipe(map((res) => res.data));
  }

  downloadImportTemplate(sectionId: string) {
    return this.http.get(`${this.base}/${sectionId}/enrollments/import/template`, {
      responseType: 'blob',
    });
  }
}
