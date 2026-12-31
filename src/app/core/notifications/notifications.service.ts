import { HttpClient, HttpParams } from '@angular/common/http';
import { Service, inject, signal } from '@angular/core';
import { map, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse, PagedList } from '../api/api-models';
import { NotificationItem, NotificationSettings, NotificationStats } from './notification.models';

@Service()
export class NotificationsService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiBaseUrl}/api/notifications`;

  readonly unreadCount = signal(0);

  /** The tiles count what the page holds, so they pass no exclusions; the list passes its own. */
  stats(excludePinned = false, excludeLogin = false, searchTerm?: string) {
    let params = new HttpParams();
    if (excludePinned) params = params.set('excludePinned', true);
    if (excludeLogin) params = params.set('excludeLogin', true);
    if (searchTerm?.trim()) params = params.set('searchTerm', searchTerm.trim());
    return this.http
      .get<ApiResponse<NotificationStats>>(`${this.base}/stats`, { params })
      .pipe(map((res) => res.data));
  }

  list(
    searchTerm?: string,
    page = 1,
    pageSize = 20,
    isRead?: boolean,
    type?: number,
    excludePinned = false,
    excludeLogin = false,
  ) {
    let params = new HttpParams().set('page', page).set('pageSize', pageSize);
    if (searchTerm?.trim()) params = params.set('searchTerm', searchTerm.trim());
    if (isRead !== undefined) params = params.set('isRead', isRead);
    if (type !== undefined) params = params.set('type', type);
    if (excludePinned) params = params.set('excludePinned', true);
    if (excludeLogin) params = params.set('excludeLogin', true);
    return this.http
      .get<ApiResponse<PagedList<NotificationItem>>>(this.base, { params })
      .pipe(map((res) => res.data));
  }

  refreshUnread() {
    this.http
      .get<ApiResponse<{ count: number }>>(`${this.base}/unread-count`)
      .pipe(map((res) => res.data.count))
      .subscribe({ next: (c) => this.unreadCount.set(c) });
  }

  markRead(id: string) {
    return this.http
      .put<void>(`${this.base}/${id}/read`, {})
      .pipe(tap(() => this.unreadCount.update((c) => Math.max(c - 1, 0))));
  }

  markAllRead() {
    return this.http
      .put<void>(`${this.base}/read-all`, {})
      .pipe(tap(() => this.unreadCount.set(0)));
  }

  settings() {
    return this.http
      .get<ApiResponse<NotificationSettings>>(`${this.base}/settings`)
      .pipe(map((res) => res.data));
  }

  /** PUT replaces the whole preference set, so every field has to be sent back. */
  updateSettings(settings: NotificationSettings) {
    return this.http.put<void>(`${this.base}/settings`, settings);
  }
}
