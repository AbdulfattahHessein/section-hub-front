import { HttpClient, HttpParams } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { map } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ApiResponse } from '../../../core/api/api-models';
import { Slot, SlotPayload } from '../models/section.models';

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

  create(payload: SlotPayload) {
    return this.http.post<ApiResponse>(this.base, payload).pipe(map((res) => res.data.id));
  }

  update(id: string, payload: Omit<SlotPayload, 'sectionId'>) {
    return this.http.put<void>(`${this.base}/${id}`, { ...payload, id });
  }

  delete(id: string) {
    return this.http.delete<void>(`${this.base}/${id}`);
  }
}
