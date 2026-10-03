import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ApiResponse } from '../../../core/api/api-models';
import { Role, RoleDetails, RolePayload } from '../models/role.models';

@Injectable({ providedIn: 'root' })
export class RolesManageService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiBaseUrl}/api/roles`;

  list(searchTerm?: string): Observable<Role[]> {
    let params = new HttpParams();
    if (searchTerm?.trim()) params = params.set('searchTerm', searchTerm.trim());
    return this.http
      .get<ApiResponse<Role[]>>(this.base, { params })
      .pipe(map((res) => res.data ?? []));
  }

  get(id: string): Observable<RoleDetails> {
    return this.http
      .get<ApiResponse<RoleDetails>>(`${this.base}/${id}`)
      .pipe(map((res) => res.data!));
  }

  create(payload: RolePayload): Observable<string> {
    return this.http
      .post<ApiResponse<{ id: string }>>(this.base, payload)
      .pipe(map((res) => res.data!.id));
  }

  update(id: string, payload: RolePayload): Observable<unknown> {
    return this.http.put(`${this.base}/${id}`, { ...payload, id });
  }

  delete(id: string): Observable<unknown> {
    return this.http.delete(`${this.base}/${id}`);
  }

  setPermissions(id: string, permissionIds: string[]): Observable<unknown> {
    return this.http.put(`${this.base}/${id}/permissions`, { id, permissionIds });
  }
}
