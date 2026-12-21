import { HttpClient, HttpParams } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { map } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ApiResponse, PagedList } from '../../../core/api/api-models';
import {
  SwapOption,
  SwapProposalRow,
  SwapQueueRow,
  SwapRequestRow,
} from '../models/swap.models';

/** Student + administrator endpoints of the section exchange. */
@Service()
export class SwapsService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiBaseUrl}/api/swaps`;

  // ---- student ----
  options() {
    return this.http
      .get<ApiResponse<SwapOption[]>>(`${this.base}/requests/options`)
      .pipe(map((res) => res.data));
  }

  myRequests() {
    return this.http
      .get<ApiResponse<SwapRequestRow[]>>(`${this.base}/requests/mine`)
      .pipe(map((res) => res.data));
  }

  create(fromSectionId: string, toSectionId: string) {
    return this.http
      .post<ApiResponse>(`${this.base}/requests`, { fromSectionId, toSectionId })
      .pipe(map((res) => res.data.id));
  }

  cancel(id: string) {
    return this.http.delete<void>(`${this.base}/requests/${id}`);
  }

  myProposals() {
    return this.http
      .get<ApiResponse<SwapProposalRow[]>>(`${this.base}/proposals/mine`)
      .pipe(map((res) => res.data));
  }

  confirm(id: string) {
    return this.http.post<void>(`${this.base}/proposals/${id}/confirm`, {});
  }

  reject(id: string) {
    return this.http.post<void>(`${this.base}/proposals/${id}/reject`, {});
  }

  // ---- administrator ----
  queue(status?: number, page = 1, pageSize = 50) {
    let params = new HttpParams().set('page', page).set('pageSize', pageSize);
    if (status !== undefined) params = params.set('status', status);
    return this.http
      .get<ApiResponse<PagedList<SwapQueueRow>>>(`${this.base}/proposals`, { params })
      .pipe(map((res) => res.data));
  }

  approve(id: string) {
    return this.http.post<void>(`${this.base}/proposals/${id}/approve`, {});
  }

  decline(id: string) {
    return this.http.post<void>(`${this.base}/proposals/${id}/decline`, {});
  }
}
