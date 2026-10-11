import { HttpClient } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { map } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ApiResponse } from '../../../core/api/api-models';

export interface StaffDashboard {
  sectionsCount: number;
  unreadNotificationsCount: number;
}

export interface StudentEnrolledSection {
  sectionId: string;
  sectionNumber: string;
  courseCode: string;
  courseTitle: string;
}

export interface StudentDashboard {
  enrolledSectionsCount: number;
  unreadNotificationsCount: number;
  mySections: StudentEnrolledSection[];
}

@Service()
export class DashboardService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiBaseUrl}/api/dashboard`;

  staff() {
    return this.http
      .get<ApiResponse<StaffDashboard>>(`${this.base}/staff`)
      .pipe(map((res) => res.data));
  }

  student() {
    return this.http
      .get<ApiResponse<StudentDashboard>>(`${this.base}/student`)
      .pipe(map((res) => res.data));
  }
}
