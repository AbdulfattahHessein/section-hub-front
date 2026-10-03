import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, map, tap } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ApiResponse, PagedList } from '../../../core/api/api-models';
import { NotificationItem } from '../models/notification.models';

@Injectable({ providedIn: 'root' })
export class NotificationsService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiBaseUrl}/api/notifications`;

  readonly unreadCount = signal(0);

  list(searchTerm?: string, page = 1, pageSize = 20): Observable<PagedList<NotificationItem>> {
    let params = new HttpParams().set('page', page).set('pageSize', pageSize);
    if (searchTerm?.trim()) params = params.set('searchTerm', searchTerm.trim());
    return this.http
      .get<ApiResponse<PagedList<NotificationItem>>>(this.base, { params })
      .pipe(map((res) => res.data!));
  }

  refreshUnread(): void {
    this.http
      .get<ApiResponse<number>>(`${this.base}/unread-count`)
      .pipe(map((res) => res.data ?? 0))
      .subscribe({ next: (c) => this.unreadCount.set(c) });
  }

  markRead(id: string): Observable<unknown> {
    return this.http.put(`${this.base}/${id}/read`, {}).pipe(
      tap(() => this.unreadCount.update((c) => Math.max(c - 1, 0))),
    );
  }

  markAllRead(): Observable<unknown> {
    return this.http
      .put(`${this.base}/read-all`, {})
      .pipe(tap(() => this.unreadCount.set(0)));
  }
}
