import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ApiResponse } from '../../../core/api/api-models';
import { Section, SectionPayload, TeachingLoadRow } from '../models/section.models';

@Injectable({ providedIn: 'root' })
export class SectionsService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiBaseUrl}/api/sections`;

  list(courseOfferingId?: string, termId?: string): Observable<Section[]> {
    let params = new HttpParams();
    if (courseOfferingId) params = params.set('courseOfferingId', courseOfferingId);
    if (termId) params = params.set('termId', termId);
    return this.http
      .get<ApiResponse<Section[]>>(this.base, { params })
      .pipe(map((res) => res.data ?? []));
  }

  get(id: string): Observable<Section> {
    return this.http
      .get<ApiResponse<Section>>(`${this.base}/${id}`)
      .pipe(map((res) => res.data!));
  }

  create(payload: SectionPayload): Observable<string> {
    return this.http
      .post<ApiResponse<{ id: string }>>(this.base, payload)
      .pipe(map((res) => res.data!.id));
  }

  update(id: string, sectionNumber: string, maxCapacity: number): Observable<unknown> {
    return this.http.put(`${this.base}/${id}`, { id, sectionNumber, maxCapacity });
  }

  delete(id: string): Observable<unknown> {
    return this.http.delete(`${this.base}/${id}`);
  }

  assignTA(sectionId: string, taUserId: string, isPrimary: boolean): Observable<unknown> {
    return this.http.post(`${this.base}/${sectionId}/staff`, {
      sectionId,
      TA_UserId: taUserId,
      isPrimary,
    });
  }

  removeTA(sectionId: string, taUserId: string): Observable<unknown> {
    return this.http.delete(`${this.base}/${sectionId}/staff/${taUserId}`);
  }

  setPrimary(sectionId: string, taUserId: string): Observable<unknown> {
    return this.http.put(`${this.base}/${sectionId}/staff/primary`, {
      sectionId,
      ta_UserId: taUserId,
    });
  }

  teachingLoad(termId?: string, courseOfferingId?: string): Observable<TeachingLoadRow[]> {
    let params = new HttpParams();
    if (termId) params = params.set('termId', termId);
    if (courseOfferingId) params = params.set('courseOfferingId', courseOfferingId);
    return this.http
      .get<ApiResponse<TeachingLoadRow[]>>(`${this.base}/teaching-load`, { params })
      .pipe(map((res) => res.data ?? []));
  }
}
