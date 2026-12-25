import { HttpClient, HttpParams } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { map } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ApiResponse } from '../../../core/api/api-models';
import { GradeChangePage } from '../models/audit.models';

@Service()
export class GradeAuditService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiBaseUrl}/api/gradebook/audit`;

  list(filter: {
    offeringId?: string | null;
    studentId?: string | null;
    from?: string | null;
    to?: string | null;
    changedBy?: string | null;
    page?: number;
    pageSize?: number;
  }) {
    let params = new HttpParams();
    if (filter.offeringId) params = params.set('offeringId', filter.offeringId);
    if (filter.studentId) params = params.set('studentId', filter.studentId);
    if (filter.from) params = params.set('from', filter.from);
    if (filter.to) params = params.set('to', filter.to);
    if (filter.changedBy) params = params.set('changedBy', filter.changedBy);
    if (filter.page) params = params.set('page', String(filter.page));
    if (filter.pageSize) params = params.set('pageSize', String(filter.pageSize));

    return this.http
      .get<ApiResponse<GradeChangePage>>(this.base, { params })
      .pipe(map((res) => res.data));
  }

  /** Writes the previous value back as a new change; nothing is deleted. */
  revert(gradeRecordId: string, reason: string) {
    return this.http.post<void>(`${this.base}/${gradeRecordId}/revert`, { reason });
  }
}
