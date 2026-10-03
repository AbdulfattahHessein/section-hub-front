import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ApiResponse } from '../../../core/api/api-models';
import { Gradebook, Transcript } from '../models/grading.models';

@Injectable({ providedIn: 'root' })
export class GradebookService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiBaseUrl}/api/gradebook`;

  get(offeringId: string, sectionId?: string): Observable<Gradebook> {
    let params = new HttpParams();
    if (sectionId) params = params.set('sectionId', sectionId);
    return this.http
      .get<ApiResponse<Gradebook>>(`${this.base}/offerings/${offeringId}`, { params })
      .pipe(map((res) => res.data!));
  }

  transcript(offeringId: string, studentId: string): Observable<Transcript> {
    return this.http
      .get<ApiResponse<Transcript>>(`${this.base}/offerings/${offeringId}/students/${studentId}`)
      .pipe(map((res) => res.data!));
  }

  upsert(assessmentItemId: string, studentId: string, score: number): Observable<unknown> {
    return this.http.put(`${this.base}/records`, {
      assessmentItemId,
      studentId,
      sessionId: null,
      score,
      notes: null,
    });
  }

  grantBonus(offeringId: string, studentId: string, points: number, reason: string): Observable<unknown> {
    return this.http.post(`${this.base}/bonus`, {
      studentId,
      courseOfferingId: offeringId,
      sessionId: null,
      points,
      reason,
    });
  }

  revokeBonus(id: string): Observable<unknown> {
    return this.http.delete(`${this.base}/bonus/${id}`);
  }
}
