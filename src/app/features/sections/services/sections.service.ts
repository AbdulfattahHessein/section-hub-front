import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { map } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ApiResponse } from '../../../core/api/api-models';
import { Section, SectionPayload, SectionStats } from '../models/section.models';

@Injectable({ providedIn: 'root' })
export class SectionsService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiBaseUrl}/api/sections`;

  list(courseOfferingId?: string, termId?: string) {
    let params = new HttpParams();
    if (courseOfferingId) params = params.set('courseOfferingId', courseOfferingId);
    if (termId) params = params.set('termId', termId);
    return this.http
      .get<ApiResponse<Section[]>>(this.base, { params })
      .pipe(map((res) => res.data));
  }

  stats(courseOfferingId?: string, termId?: string) {
    let params = new HttpParams();
    if (courseOfferingId) params = params.set('courseOfferingId', courseOfferingId);
    if (termId) params = params.set('termId', termId);
    return this.http
      .get<ApiResponse<SectionStats>>(`${this.base}/stats`, { params })
      .pipe(map((res) => res.data));
  }

  get(id: string) {
    return this.http.get<ApiResponse<Section>>(`${this.base}/${id}`).pipe(map((res) => res.data));
  }

  create(payload: SectionPayload) {
    return this.http.post<ApiResponse>(this.base, payload).pipe(map((res) => res.data.id));
  }

  update(id: string, sectionNumber: string, maxCapacity: number) {
    return this.http.put<void>(`${this.base}/${id}`, { id, sectionNumber, maxCapacity });
  }

  delete(id: string) {
    return this.http.delete<void>(`${this.base}/${id}`);
  }

  assignTA(sectionId: string, taUserId: string, isPrimary: boolean) {
    return this.http.post(`${this.base}/${sectionId}/staff`, {
      sectionId,
      TA_UserId: taUserId,
      isPrimary,
    });
  }

  removeTA(sectionId: string, taUserId: string) {
    return this.http.delete<void>(`${this.base}/${sectionId}/staff/${taUserId}`);
  }

  setPrimary(sectionId: string, taUserId: string) {
    return this.http.put<void>(`${this.base}/${sectionId}/staff/primary`, {
      sectionId,
      ta_UserId: taUserId,
    });
  }
}
