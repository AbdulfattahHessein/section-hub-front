import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ApiResponse } from '../../../core/api/api-models';
import { Role } from '../models/user.models';

@Injectable({ providedIn: 'root' })
export class RolesService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiBaseUrl}/api/roles`;

  list(): Observable<Role[]> {
    return this.http
      .get<ApiResponse<Role[]>>(this.base)
      .pipe(map((res) => res.data ?? []));
  }
}
