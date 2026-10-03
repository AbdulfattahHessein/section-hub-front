import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ApiResponse } from '../../../core/api/api-models';
import { Permission } from '../models/role.models';

@Injectable({ providedIn: 'root' })
export class PermissionsService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiBaseUrl}/api/permissions`;

  list(searchTerm?: string, resource?: string): Observable<Permission[]> {
    let params = new HttpParams();
    if (searchTerm?.trim()) params = params.set('searchTerm', searchTerm.trim());
    if (resource) params = params.set('resource', resource);
    return this.http
      .get<ApiResponse<Permission[]>>(this.base, { params })
      .pipe(map((res) => res.data ?? []));
  }

  update(id: string, displayName: string, resource: string, action: string): Observable<unknown> {
    return this.http.put(`${this.base}/${id}`, { id, displayName, resource, action });
  }
}
