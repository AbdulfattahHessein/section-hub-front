import { HttpClient, HttpParams } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { map } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ApiResponse } from '../../../core/api/api-models';
import { FreeVenue, LiveCourseRow, StudentScheduleRow, TaScheduleRow, VenueScheduleRow } from '../models/section.models';

export interface TimetableTimeFilter {
  termId?: string;
  dayOfWeek?: number;
  /** Point-in-time "HH:mm" — takes precedence over start/end. */
  time?: string;
  start?: string;
  end?: string;
  /** "yyyy-MM-dd" — overlays actual sessions for that date. */
  date?: string;
}

@Service()
export class TimetableService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiBaseUrl}/api/timetable`;

  private timeParams(filter: TimetableTimeFilter): HttpParams {
    let params = new HttpParams();
    if (filter.termId) params = params.set('termId', filter.termId);
    if (filter.dayOfWeek !== undefined && filter.dayOfWeek !== null)
      params = params.set('dayOfWeek', filter.dayOfWeek);
    if (filter.time) params = params.set('time', filter.time);
    if (filter.start) params = params.set('start', filter.start);
    if (filter.end) params = params.set('end', filter.end);
    if (filter.date) params = params.set('date', filter.date);
    return params;
  }

  taSchedule(taId: string, filter: TimetableTimeFilter = {}) {
    return this.http
      .get<ApiResponse<TaScheduleRow[]>>(`${this.base}/ta/${taId}`, {
        params: this.timeParams(filter),
      })
      .pipe(map((res) => res.data));
  }

  venueSchedule(venueId: string, filter: TimetableTimeFilter = {}) {
    return this.http
      .get<ApiResponse<VenueScheduleRow[]>>(`${this.base}/venue/${venueId}`, {
        params: this.timeParams(filter),
      })
      .pipe(map((res) => res.data));
  }

  studentSchedule(studentId: string, filter: TimetableTimeFilter = {}) {
    return this.http
      .get<ApiResponse<StudentScheduleRow[]>>(`${this.base}/student/${studentId}`, {
        params: this.timeParams(filter),
      })
      .pipe(map((res) => res.data));
  }

  liveCourses(filter: TimetableTimeFilter = {}) {
    return this.http
      .get<ApiResponse<LiveCourseRow[]>>(`${this.base}/live`, {
        params: this.timeParams(filter),
      })
      .pipe(map((res) => res.data));
  }

  freeVenues(filter: {
    days: number[];
    start: string;
    end: string;
    termId?: string;
    venueType?: number;
    minCapacity?: number;
  }) {
    let params = new HttpParams();
    for (const d of filter.days) params = params.append('days', d);
    params = params.set('start', filter.start).set('end', filter.end);
    if (filter.termId) params = params.set('termId', filter.termId);
    if (filter.venueType !== undefined && filter.venueType !== null)
      params = params.set('venueType', filter.venueType);
    if (filter.minCapacity !== undefined && filter.minCapacity !== null)
      params = params.set('minCapacity', filter.minCapacity);
    return this.http
      .get<ApiResponse<FreeVenue[]>>(`${this.base}/free-venues`, { params })
      .pipe(map((res) => res.data));
  }
}
