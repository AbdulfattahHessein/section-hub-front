import { HttpClient, HttpParams } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { map } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ApiResponse } from '../../../core/api/api-models';
import { Permission, PermissionStats } from '../models/role.models';

@Service()
export class PermissionsService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiBaseUrl}/api/permissions`;

  stats() {
    return this.http
      .get<ApiResponse<PermissionStats>>(`${this.base}/stats`)
      .pipe(map((res) => res.data));
  }

  list(searchTerm?: string, resource?: string, action?: string) {
    let params = new HttpParams();
    if (searchTerm?.trim()) params = params.set('searchTerm', searchTerm.trim());
    if (resource) params = params.set('resource', resource);
    if (action) params = params.set('action', action);
    return this.http
      .get<ApiResponse<Permission[]>>(this.base, { params })
      .pipe(map((res) => res.data));
  }

  update(id: string, displayName: string, resource: string, action: string) {
    return this.http.put<void>(`${this.base}/${id}`, { id, displayName, resource, action });
  }
}
