import { HttpClient, HttpParams } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { map } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ApiResponse } from '../../../core/api/api-models';
import { StudentProfile } from '../models/student-profile.models';

@Service()
export class StudentProfileService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiBaseUrl}/api/student-profiles`;

  get(studentId: string, termId?: string) {
    let params = new HttpParams();
    if (termId) params = params.set('termId', termId);
    return this.http
      .get<ApiResponse<StudentProfile>>(`${this.base}/${studentId}`, { params })
      .pipe(map((res) => res.data));
  }
}
