import { HttpClient } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { map } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ApiResponse } from '../../../core/api/api-models';

/** One of the student's courses, as the student-scoped endpoint reports it. */
export interface MyGradeItem {
  assessmentItemId: string;
  title: string;
  maxScore: number;
  score: number | null;
}

export interface MyGradeBonus {
  id: string;
  points: number;
  reason: string;
  awardedAt: string;
}

export interface MyCourseGrades {
  courseOfferingId: string;
  courseCode: string;
  courseTitle: string;
  yearWorkMaxScore: number;
  items: MyGradeItem[];
  bonuses: MyGradeBonus[];
  rawTotal: number;
  cappedTotal: number;
  isCapped: boolean;
}

/** One section the student sits in, with the course it belongs to. */
export interface MySection {
  sectionId: string;
  courseOfferingId: string;
  sectionNumber: string;
  courseCode: string;
  courseTitle: string;
  taName?: string | null;
}

/**
 * The student-scoped reads (/api/me/*). The policy behind them checks the account type, not a
 * permission, so a student gets their own rows and a staff account gets 403 — the page never
 * has to narrow a faculty-wide answer down to one person.
 */
@Service()
export class MeService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiBaseUrl}/api/me`;

  grades() {
    return this.http
      .get<ApiResponse<MyCourseGrades[]>>(`${this.base}/grades`)
      .pipe(map((res) => res.data));
  }

  sections() {
    return this.http
      .get<ApiResponse<MySection[]>>(`${this.base}/sections`)
      .pipe(map((res) => res.data));
  }
}
