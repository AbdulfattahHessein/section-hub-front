import { HttpClient, HttpParams } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { map } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ApiResponse } from '../../../core/api/api-models';
import { Course, CoursePayload } from '../models/academic.models';

@Service()
export class CoursesService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiBaseUrl}/api/courses`;

  list(searchTerm?: string) {
    let params = new HttpParams();
    if (searchTerm?.trim()) params = params.set('searchTerm', searchTerm.trim());
    return this.http.get<ApiResponse<Course[]>>(this.base, { params }).pipe(map((res) => res.data));
  }

  create(payload: CoursePayload) {
    return this.http.post<ApiResponse>(this.base, payload).pipe(map((res) => res.data.id));
  }

  update(id: string, payload: CoursePayload) {
    return this.http.put<void>(`${this.base}/${id}`, { ...payload, id });
  }

  delete(id: string) {
    return this.http.delete<void>(`${this.base}/${id}`);
  }
}
