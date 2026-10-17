import { HttpClient, HttpParams } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { map } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ApiResponse, PagedList } from '../../../core/api/api-models';
import { Venue, VenuePayload, VenueStats, VenuesFilter } from '../models/venue.models';

@Service()
export class VenuesService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiBaseUrl}/api/venues`;

  /** Stat-card counters — follow the same filters as the list. */
  stats(filter: Omit<VenuesFilter, 'page' | 'pageSize'> = {}) {
    let params = new HttpParams();
    if (filter.searchTerm?.trim()) params = params.set('searchTerm', filter.searchTerm.trim());
    if (filter.venueType) params = params.set('venueType', filter.venueType);
    if (filter.minCapacity) params = params.set('minCapacity', filter.minCapacity);
    return this.http
      .get<ApiResponse<VenueStats>>(`${this.base}/stats`, { params })
      .pipe(map((res) => res.data));
  }

  list(filter: VenuesFilter = {}) {
    let params = new HttpParams();
    if (filter.searchTerm?.trim()) params = params.set('searchTerm', filter.searchTerm.trim());
    if (filter.venueType) params = params.set('venueType', filter.venueType);
    if (filter.minCapacity) params = params.set('minCapacity', filter.minCapacity);
    if (filter.page) params = params.set('page', filter.page);
    if (filter.pageSize) params = params.set('pageSize', filter.pageSize);
    return this.http
      .get<ApiResponse<PagedList<Venue>>>(this.base, { params })
      .pipe(map((res) => res.data));
  }

  create(payload: VenuePayload) {
    return this.http.post<ApiResponse>(this.base, payload).pipe(map((res) => res.data.id));
  }

  update(id: string, payload: VenuePayload) {
    return this.http.put<void>(`${this.base}/${id}`, { ...payload, id });
  }

  delete(id: string) {
    return this.http.delete<void>(`${this.base}/${id}`);
  }
}
