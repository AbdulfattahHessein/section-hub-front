import { HttpClient, HttpParams } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { map } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ApiResponse } from '../../../core/api/api-models';
import {
  ProfileAttendanceItem,
  ProfileGradeRow,
  ProfileScheduleSlot,
  ProfileSummary,
} from '../models/student-profile.models';

@Service()
export class StudentProfileService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiBaseUrl}/api/student-profiles`;

  private termParams(termId?: string) {
    let params = new HttpParams();
    if (termId) params = params.set('termId', termId);
    return params;
  }

  summary(studentId: string, termId?: string) {
    return this.http
      .get<ApiResponse<ProfileSummary>>(`${this.base}/${studentId}/summary`, {
        params: this.termParams(termId),
      })
      .pipe(map((res) => res.data));
  }

  schedule(studentId: string, termId?: string) {
    return this.http
      .get<ApiResponse<{ schedule: ProfileScheduleSlot[] }>>(
        `${this.base}/${studentId}/schedule`,
        { params: this.termParams(termId) },
      )
      .pipe(map((res) => res.data.schedule));
  }

  attendance(studentId: string, termId?: string) {
    return this.http
      .get<ApiResponse<{ attendance: ProfileAttendanceItem[] }>>(
        `${this.base}/${studentId}/attendance`,
        { params: this.termParams(termId) },
      )
      .pipe(map((res) => res.data.attendance));
  }

  grades(studentId: string, termId?: string) {
    return this.http
      .get<ApiResponse<{ grades: ProfileGradeRow[] }>>(`${this.base}/${studentId}/grades`, {
        params: this.termParams(termId),
      })
      .pipe(map((res) => res.data.grades));
  }
}
