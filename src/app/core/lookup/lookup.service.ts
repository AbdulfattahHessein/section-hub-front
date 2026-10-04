import { HttpClient, HttpParams } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse } from '../api/api-models';

export interface OfferingOption {
  id: string;
  courseId: string;
  termId: string;
  termType: number;
  academicYearName: string;
  courseCode: string;
  courseTitle: string;
}

export interface SectionOption {
  id: string;
  courseOfferingId: string;
  sectionNumber: string;
}

export interface VenueOption {
  id: string;
  name: string;
  venueType: number;
  capacity: number;
}

export interface TermOption {
  id: string;
  academicYearId: string;
  academicYearName: string;
  termType: number;
  isCurrent: boolean;
}

export interface CourseOption {
  id: string;
  code: string;
  title: string;
}

export interface YearOption {
  id: string;
  name: string;
  isActive: boolean;
}

export interface WeekOption {
  id: string;
  courseOfferingId: string;
  weekNumber: number;
  title: string;
}

export interface PeopleCapabilityFilter {
  canEnroll?: boolean;
  canTeach?: boolean;
  canLead?: boolean;
}

export interface PersonOption {
  id: string;
  name: string;
  email: string;
  universityCode?: string | null;
}

/**
 * Auth-only scoped dropdown options (GET /api/lookup/*).
 * Use for selects so TAs/students never hit 403 on full GetAll endpoints.
 */
@Service()
export class LookupService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiBaseUrl}/api/lookup`;

  private get<T>(path: string, params?: HttpParams): Observable<T[]> {
    return this.http
      .get<ApiResponse<T[]>>(`${this.base}/${path}`, { params })
      .pipe(map((res) => res.data ?? []));
  }

  offerings(filter?: { termId?: string; academicYearId?: string }): Observable<OfferingOption[]> {
    let params: HttpParams | undefined;
    if (filter?.termId) params = (params ?? new HttpParams()).set('termId', filter.termId);
    if (filter?.academicYearId)
      params = (params ?? new HttpParams()).set('academicYearId', filter.academicYearId);
    return this.get<OfferingOption>('offerings', params);
  }

  sections(courseOfferingId?: string): Observable<SectionOption[]> {
    let params: HttpParams | undefined;
    if (courseOfferingId) params = new HttpParams().set('courseOfferingId', courseOfferingId);
    return this.get<SectionOption>('sections', params);
  }

  venues(): Observable<VenueOption[]> {
    return this.get<VenueOption>('venues');
  }

  terms(): Observable<TermOption[]> {
    return this.get<TermOption>('terms');
  }

  courses(): Observable<CourseOption[]> {
    return this.get<CourseOption>('courses');
  }

  years(): Observable<YearOption[]> {
    return this.get<YearOption>('years');
  }

  weeks(courseOfferingId?: string): Observable<WeekOption[]> {
    let params: HttpParams | undefined;
    if (courseOfferingId) params = new HttpParams().set('courseOfferingId', courseOfferingId);
    return this.get<WeekOption>('weeks', params);
  }

  people(
    filter: PeopleCapabilityFilter,
    searchTerm?: string,
  ): Observable<PersonOption[]> {
    let params = new HttpParams();
    if (filter.canEnroll) params = params.set('canEnroll', 'true');
    if (filter.canTeach) params = params.set('canTeach', 'true');
    if (filter.canLead) params = params.set('canLead', 'true');
    if (searchTerm?.trim()) params = params.set('searchTerm', searchTerm.trim());
    return this.get<PersonOption>('people', params);
  }
}
