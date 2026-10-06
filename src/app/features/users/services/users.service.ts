import { HttpClient, HttpParams } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ApiResponse, PagedList } from '../../../core/api/api-models';
import { CreateUserPayload, UpdateUserPayload, User, UsersFilter } from '../models/user.models';

@Service()
export class UsersService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiBaseUrl}/api/users`;

  list(filter: UsersFilter): Observable<PagedList<User>> {
    let params = new HttpParams()
      .set('page', filter.page)
      .set('pageSize', filter.pageSize);
    if (filter.searchTerm?.trim()) params = params.set('searchTerm', filter.searchTerm.trim());
    if (filter.roleName) params = params.set('roleName', filter.roleName);
    if (filter.userType !== undefined) params = params.set('userType', String(filter.userType));
    if (filter.isActive !== undefined) params = params.set('isActive', filter.isActive);
    return this.http
      .get<ApiResponse<PagedList<User>>>(this.base, { params })
      .pipe(map((res) => res.data!));
  }

  create(payload: CreateUserPayload): Observable<string> {
    return this.http
      .post<ApiResponse<{ id: string }>>(this.base, payload)
      .pipe(map((res) => res.data!.id));
  }

  update(id: string, payload: UpdateUserPayload): Observable<unknown> {
    return this.http.put(`${this.base}/${id}`, { ...payload, id });
  }

  setRoles(id: string, roleNames: string[]): Observable<unknown> {
    return this.http.put(`${this.base}/${id}/roles`, { id, roleNames });
  }

  activate(id: string): Observable<unknown> {
    return this.http.put(`${this.base}/${id}/activate`, null);
  }

  deactivate(id: string): Observable<unknown> {
    return this.http.put(`${this.base}/${id}/deactivate`, null);
  }

  resetPassword(id: string, newPassword: string): Observable<unknown> {
    return this.http.put(`${this.base}/${id}/password`, { id, newPassword });
  }
}
