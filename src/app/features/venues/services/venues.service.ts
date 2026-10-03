import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ApiResponse } from '../../../core/api/api-models';
import { Venue, VenuePayload, VenuesFilter } from '../models/venue.models';

@Injectable({ providedIn: 'root' })
export class VenuesService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiBaseUrl}/api/venues`;

  list(filter: VenuesFilter = {}): Observable<Venue[]> {
    let params = new HttpParams();
    if (filter.searchTerm?.trim()) params = params.set('searchTerm', filter.searchTerm.trim());
    if (filter.venueType) params = params.set('venueType', filter.venueType);
    if (filter.minCapacity) params = params.set('minCapacity', filter.minCapacity);
    return this.http
      .get<ApiResponse<Venue[]>>(this.base, { params })
      .pipe(map((res) => res.data ?? []));
  }

  create(payload: VenuePayload): Observable<string> {
    return this.http
      .post<ApiResponse<{ id: string }>>(this.base, payload)
      .pipe(map((res) => res.data!.id));
  }

  update(id: string, payload: VenuePayload): Observable<unknown> {
    return this.http.put(`${this.base}/${id}`, { ...payload, id });
  }

  delete(id: string): Observable<unknown> {
    return this.http.delete(`${this.base}/${id}`);
  }
}
