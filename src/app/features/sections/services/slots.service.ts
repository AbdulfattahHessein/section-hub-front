import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ApiResponse } from '../../../core/api/api-models';
import { Slot, SlotPayload } from '../models/section.models';

@Injectable({ providedIn: 'root' })
export class SlotsService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiBaseUrl}/api/schedule-slots`;

  list(sectionId?: string, termId?: string): Observable<Slot[]> {
    let params = new HttpParams();
    if (sectionId) params = params.set('sectionId', sectionId);
    if (termId) params = params.set('termId', termId);
    return this.http
      .get<ApiResponse<Slot[]>>(this.base, { params })
      .pipe(map((res) => res.data ?? []));
  }

  create(payload: SlotPayload): Observable<string> {
    return this.http
      .post<ApiResponse<{ id: string }>>(this.base, payload)
      .pipe(map((res) => res.data!.id));
  }

  update(id: string, payload: Omit<SlotPayload, 'sectionId'>): Observable<unknown> {
    return this.http.put(`${this.base}/${id}`, { ...payload, id });
  }

  delete(id: string): Observable<unknown> {
    return this.http.delete(`${this.base}/${id}`);
  }
}
