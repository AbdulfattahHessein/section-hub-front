import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ApiResponse } from '../../../core/api/api-models';
import { StudentProfile } from '../models/student-profile.models';

@Injectable({ providedIn: 'root' })
export class StudentProfileService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiBaseUrl}/api/student-profiles`;

  get(studentId: string, termId?: string): Observable<StudentProfile> {
    let params = new HttpParams();
    if (termId) params = params.set('termId', termId);
    return this.http
      .get<ApiResponse<StudentProfile>>(`${this.base}/${studentId}`, { params })
      .pipe(map((res) => res.data!));
  }
}
