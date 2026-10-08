import { HttpClient, HttpParams } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { map } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ApiResponse } from '../../../core/api/api-models';
import { Role, RoleDetails, RolePayload } from '../models/role.models';

@Service()
export class RolesManageService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiBaseUrl}/api/roles`;

  list(searchTerm?: string) {
    let params = new HttpParams();
    if (searchTerm?.trim()) params = params.set('searchTerm', searchTerm.trim());
    return this.http.get<ApiResponse<Role[]>>(this.base, { params }).pipe(map((res) => res.data));
  }

  get(id: string) {
    return this.http
      .get<ApiResponse<RoleDetails>>(`${this.base}/${id}`)
      .pipe(map((res) => res.data));
  }

  create(payload: RolePayload) {
    return this.http.post<ApiResponse>(this.base, payload).pipe(map((res) => res.data.id));
  }

  update(id: string, payload: RolePayload) {
    return this.http.put<void>(`${this.base}/${id}`, { ...payload, id });
  }

  delete(id: string) {
    return this.http.delete<void>(`${this.base}/${id}`);
  }

  setPermissions(id: string, permissionIds: string[]) {
    return this.http.put<void>(`${this.base}/${id}/permissions`, { id, permissionIds });
  }
}
