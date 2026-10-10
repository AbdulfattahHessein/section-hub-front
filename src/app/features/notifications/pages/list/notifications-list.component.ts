import { Component, effect, inject, signal, untracked } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { AuthStore } from '../../../../core/auth/auth.store';
import { HasPermissionDirective } from '../../../../core/auth/has-permission.directive';
import { AppPermissions } from '../../../../core/auth/permissions';
import { PagerComponent } from '../../../../shared/pager/pager.component';
import { SearchClearDirective } from '../../../../shared/search-clear/search-clear.directive';
import { NotificationListComponent } from '../../components/notification-list/notification-list.component';
import { NotificationItem } from '../../models/notification.models';
import { NotificationsService } from '../../services/notifications.service';

@Component({
  selector: 'app-notifications-list',

  imports: [TranslatePipe, HasPermissionDirective, NotificationListComponent, PagerComponent, SearchClearDirective],
  templateUrl: './notifications-list.component.html',
})
export class NotificationsListComponent {
  readonly api = inject(NotificationsService);
  private readonly auth = inject(AuthStore);
  readonly P = AppPermissions;
  readonly items = signal<NotificationItem[]>([]);
  readonly loading = signal(false);
  readonly search = signal('');
  readonly page = signal(1);
  readonly totalPages = signal(1);
  readonly totalCount = signal(0);

  constructor() {
    effect(() => {
      this.search();
      this.page.set(1);
      untracked(() => this.load());
    });
  }

  load() {
    this.loading.set(true);
    this.api.list(this.search() || undefined, this.page()).subscribe({
      next: (paged) => {
        this.items.set(paged.items);
        this.totalCount.set(paged.pagination.totalCount);
        this.totalPages.set(Math.max(paged.pagination.totalPages, 1));
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
      },
    });
  }

  prevPage() {
    if (this.page() > 1) {
      this.page.update((p) => p - 1);
      this.load();
    }
  }

  nextPage() {
    if (this.page() < this.totalPages()) {
      this.page.update((p) => p + 1);
      this.load();
    }
  }

  markRead(row: NotificationItem) {
    if (row.isRead || !this.auth.has(AppPermissions.notificationsUpdate)) return;
    this.api.markRead(row.id).subscribe({
      next: () =>
        this.items.update((rows) =>
          rows.map((r) => (r.id === row.id ? { ...r, isRead: true } : r)),
        ),
    });
  }

  markAll() {
    this.api.markAllRead().subscribe({
      next: () => this.items.update((rows) => rows.map((r) => ({ ...r, isRead: true }))),
    });
  }
}
