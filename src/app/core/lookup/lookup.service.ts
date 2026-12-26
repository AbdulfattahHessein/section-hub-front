import { HttpClient, HttpParams } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { Observable, map, of, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse } from '../api/api-models';
import { UserType } from '../auth/user-type';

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
  /** The API already sends both; the term's weeks are derived from them. */
  startDate: string;
  endDate: string;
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
  isArchived: boolean;
}

export interface WeekOption {
  id: string;
  courseOfferingId: string;
  weekNumber: number;
  title: string;
}

export interface PeopleFilter {
  userType?: UserType;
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
/** Dropdown lists change rarely; a 60s in-memory cache turns the repeat
 *  fetches every page/modal made into instant hits. Years/terms stay uncached
 *  (see below) because AcademicContextService.reload() must see mutations. */
const CACHE_TTL_MS = 60_000;

@Service()
export class LookupService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiBaseUrl}/api/lookup`;
  private readonly cache = new Map<string, { at: number; data: unknown[] }>();

  private get<T>(path: string, params?: HttpParams): Observable<T[]> {
    const key = `${path}?${params?.toString() ?? ''}`;
    const hit = this.cache.get(key);
    if (hit && Date.now() - hit.at < CACHE_TTL_MS) {
      return of(hit.data as T[]);
    }

    return this.http.get<ApiResponse<T[]>>(`${this.base}/${path}`, { params }).pipe(
      map((res) => res.data),
      tap((data) => this.cache.set(key, { at: Date.now(), data })),
    );
  }

  private getUncached<T>(path: string, params?: HttpParams): Observable<T[]> {
    return this.http
      .get<ApiResponse<T[]>>(`${this.base}/${path}`, { params })
      .pipe(map((res) => res.data));
  }

  offerings(filter?: { termId?: string; academicYearId?: string }) {
    let params: HttpParams | undefined;
    if (filter?.termId) params = (params ?? new HttpParams()).set('termId', filter.termId);
    if (filter?.academicYearId)
      params = (params ?? new HttpParams()).set('academicYearId', filter.academicYearId);
    return this.get<OfferingOption>('offerings', params);
  }

  sections(courseOfferingId?: string) {
    let params: HttpParams | undefined;
    if (courseOfferingId) params = new HttpParams().set('courseOfferingId', courseOfferingId);
    return this.get<SectionOption>('sections', params);
  }

  venues() {
    return this.get<VenueOption>('venues');
  }

  terms(academicYearId?: string) {
    let params: HttpParams | undefined;
    if (academicYearId) params = new HttpParams().set('academicYearId', academicYearId);
    // Uncached on purpose: AcademicContextService.reload() calls this right
    // after a year/term mutation and must observe the new state immediately.
    return this.getUncached<TermOption>('terms', params);
  }

  courses() {
    return this.get<CourseOption>('courses');
  }

  years() {
    // Uncached for the same reason as terms() above.
    return this.getUncached<YearOption>('years');
  }

  weeks(courseOfferingId?: string) {
    let params: HttpParams | undefined;
    if (courseOfferingId) params = new HttpParams().set('courseOfferingId', courseOfferingId);
    return this.get<WeekOption>('weeks', params);
  }

  people(filter: PeopleFilter, searchTerm?: string) {
    let params = new HttpParams();
    if (filter.userType !== undefined && filter.userType !== null)
      params = params.set('userType', String(filter.userType));
    if (searchTerm?.trim()) params = params.set('searchTerm', searchTerm.trim());
    return this.get<PersonOption>('people', params);
  }
}
