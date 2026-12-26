import { HttpClient, HttpParams } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { map } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ApiResponse } from '../../../core/api/api-models';
import { Gradebook, Transcript } from '../models/grading.models';

@Service()
export class GradebookService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiBaseUrl}/api/gradebook`;

  get(offeringId: string, sectionId?: string) {
    let params = new HttpParams();
    if (sectionId) params = params.set('sectionId', sectionId);
    return this.http
      .get<ApiResponse<Gradebook>>(`${this.base}/offerings/${offeringId}`, { params })
      .pipe(map((res) => res.data));
  }

  transcript(offeringId: string, studentId: string) {
    return this.http
      .get<ApiResponse<Transcript>>(`${this.base}/offerings/${offeringId}/students/${studentId}`)
      .pipe(map((res) => res.data));
  }

  /** The same transcript, rendered server-side as a printable PDF. */
  transcriptPdf(offeringId: string, studentId: string) {
    return this.http.get(
      `${this.base}/offerings/${offeringId}/students/${studentId}/transcript.pdf`,
      { responseType: 'blob' },
    );
  }

  /** The whole sheet as a printable PDF or a workbook, rendered server-side. */
  report(offeringId: string, format: 'pdf' | 'xlsx', sectionId?: string | null) {
    let params = new HttpParams();
    if (sectionId) params = params.set('sectionId', sectionId);
    return this.http.get(`${this.base}/offerings/${offeringId}/report.${format}`, {
      params,
      observe: 'response',
      responseType: 'blob',
    });
  }

  upsert(
    assessmentItemId: string,
    studentId: string,
    score: number,
    reason: string,
    sessionId?: string | null,
  ) {
    return this.http.put<void>(`${this.base}/records`, {
      assessmentItemId,
      studentId,
      sessionId: sessionId ?? null,
      score,
      notes: null,
      reason,
    });
  }

  grantBonus(
    offeringId: string,
    studentId: string,
    points: number,
    reason: string,
    sessionId?: string | null,
  ) {
    return this.http.post(`${this.base}/bonus`, {
      studentId,
      courseOfferingId: offeringId,
      sessionId: sessionId ?? null,
      points,
      reason,
    });
  }

  revokeBonus(id: string) {
    return this.http.delete<void>(`${this.base}/bonus/${id}`);
  }
}
