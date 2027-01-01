import { HttpClient, HttpParams } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { map } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ApiResponse, PagedList } from '../../../core/api/api-models';
import {
  CreateUserPayload,
  UpdateUserPayload,
  User,
  UserImportPreview,
  UserImportResult,
  UserStats,
  UsersFilter,
} from '../models/user.models';

@Service()
export class UsersService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiBaseUrl}/api/users`;

  stats() {
    return this.http
      .get<ApiResponse<UserStats>>(`${this.base}/stats`)
      .pipe(map((res) => res.data));
  }

  list(filter: UsersFilter) {
    let params = new HttpParams().set('page', filter.page).set('pageSize', filter.pageSize);
    if (filter.searchTerm?.trim() != null)
      params = params.set('searchTerm', filter.searchTerm.trim());
    if (filter.roleName != null) params = params.set('roleName', filter.roleName);
    if (filter.userType != null) params = params.set('userType', String(filter.userType));
    if (filter.isActive != null) params = params.set('isActive', filter.isActive);
    return this.http
      .get<ApiResponse<PagedList<User>>>(this.base, { params })
      .pipe(map((res) => res.data));
  }

  create(payload: CreateUserPayload) {
    return this.http.post<ApiResponse>(this.base, payload).pipe(map((res) => res.data.id));
  }

  update(id: string, payload: UpdateUserPayload) {
    return this.http.put<void>(`${this.base}/${id}`, { ...payload, id });
  }

  setRoles(id: string, roleNames: string[]) {
    return this.http.put<void>(`${this.base}/${id}/roles`, { id, roleNames });
  }

  activate(id: string) {
    return this.http.put<void>(`${this.base}/${id}/activate`, null);
  }

  deactivate(id: string) {
    return this.http.put<void>(`${this.base}/${id}/deactivate`, null);
  }

  /** Soft delete: the account leaves every list and its email and code are freed. */
  delete(id: string) {
    return this.http.delete<void>(`${this.base}/${id}`);
  }

  resetPassword(id: string, newPassword: string) {
    return this.http.put<void>(`${this.base}/${id}/password`, { id, newPassword });
  }

  previewImport(file: File) {
    const form = new FormData();
    form.append('file', file, file.name);
    return this.http
      .post<ApiResponse<UserImportPreview>>(`${this.base}/import/preview`, form)
      .pipe(map((res) => res.data));
  }

  import(file: File) {
    const form = new FormData();
    form.append('file', file, file.name);
    return this.http
      .post<ApiResponse<UserImportResult>>(`${this.base}/import`, form)
      .pipe(map((res) => res.data));
  }

  downloadTemplate() {
    return this.http.get(`${this.base}/import/template`, { responseType: 'blob' });
  }
}
