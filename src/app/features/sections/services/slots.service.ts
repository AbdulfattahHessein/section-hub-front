import { HttpClient, HttpParams } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { map } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ApiResponse } from '../../../core/api/api-models';
import { Slot, SlotClash, SlotPayload, SlotSaveResult } from '../models/section.models';

@Service()
export class SlotsService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiBaseUrl}/api/schedule-slots`;

  list(sectionId?: string, termId?: string) {
    let params = new HttpParams();
    if (sectionId) params = params.set('sectionId', sectionId);
    if (termId) params = params.set('termId', termId);
    return this.http.get<ApiResponse<Slot[]>>(this.base, { params }).pipe(map((res) => res.data));
  }

  /** The save always succeeds; what comes back with it is the clashes it landed in. */
  create(payload: SlotPayload) {
    return this.http
      .post<ApiResponse<{ id: string; warnings?: SlotClash[] }>>(this.base, payload)
      .pipe(
        map((res) => ({ id: res.data.id, warnings: res.data.warnings ?? [] }) as SlotSaveResult)
      );
  }

  update(id: string, payload: Omit<SlotPayload, 'sectionId'>) {
    return this.http
      .put<ApiResponse<{ id: string; warnings?: SlotClash[] }>>(`${this.base}/${id}`, {
        ...payload,
        id,
      })
      .pipe(
        map((res) => ({ id: res.data?.id ?? id, warnings: res.data?.warnings ?? [] }) as SlotSaveResult)
      );
  }

  delete(id: string) {
    return this.http.delete<void>(`${this.base}/${id}`);
  }
}
