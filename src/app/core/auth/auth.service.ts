import { HttpClient } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { Observable, finalize, map, shareReplay } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse } from '../api/api-models';
import { UserType } from './user-type';

export interface LoginResponse {
  id: string;
  name: string;
  email: string;
  userType: UserType;
  roles: string[];
}

export interface MeUser {
  id: string;
  name: string;
  email: string;
  universityCode?: string | null;
  isActive: boolean;
  userType: UserType;
  roles: string[];
}

interface MeResponse {
  user: MeUser | null;
}

@Service()
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly base = environment.apiBaseUrl;

  login(email: string, password: string) {
    return this.http
      .post<ApiResponse<LoginResponse>>(`${this.base}/api/auth/login`, { email, password })
      .pipe(map((res) => res.data as LoginResponse));
  }

  me() {
    return this.http
      .get<ApiResponse<MeResponse>>(`${this.base}/api/auth/me`)
      .pipe(map((res) => res.data.user));
  }

  myPermissions() {
    return this.http
      .get<ApiResponse<string[]>>(`${this.base}/api/permissions/mine`)
      .pipe(map((res) => res.data));
  }

  logout() {
    return this.http.post(`${this.base}/api/auth/logout`, {});
  }

  /**
   * The in-flight rotation, shared by every 401 that arrives meanwhile: a second
   * refresh with the same token would look like a stolen token to the server and
   * end the whole session.
   */
  private refreshing$: Observable<unknown> | null = null;

  refresh(): Observable<unknown> {
    this.refreshing$ ??= this.http.post(`${this.base}/api/auth/refresh`, {}).pipe(
      finalize(() => (this.refreshing$ = null)),
      shareReplay(1),
    );

    return this.refreshing$;
  }

  changePassword(currentPassword: string, newPassword: string) {
    return this.http.post<void>(`${this.base}/api/auth/change-password`, {
      currentPassword,
      newPassword,
    });
  }
}
