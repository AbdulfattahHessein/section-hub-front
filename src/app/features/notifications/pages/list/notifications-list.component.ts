import { HasPermissionDirective } from '../../../../core/auth/has-permission.directive';
import { AppPermissions } from '../../../../core/auth/permissions';
import { Component, inject, signal } from '@angular/core';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { extractApiErrorMessage } from '../../../../core/api/api-error';
import { AuthStore } from '../../../../core/auth/auth.store';
import { NotificationItem } from '../../models/notification.models';
import { NotificationsService } from '../../services/notifications.service';
import { NotificationListComponent } from '../../components/notification-list/notification-list.component';
import { PagerComponent } from '../../../../shared/pager/pager.component';

@Component({
  selector: 'app-notifications-list',
  standalone: true,
  imports: [TranslatePipe, HasPermissionDirective, NotificationListComponent, PagerComponent],
  templateUrl: './notifications-list.component.html',
})
export class NotificationsListComponent {
  readonly api = inject(NotificationsService);
  private readonly auth = inject(AuthStore);
  readonly P = AppPermissions;
  private readonly translate = inject(TranslateService);

  readonly items = signal<NotificationItem[]>([]);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly search = signal('');
  readonly page = signal(1);
  readonly totalPages = signal(1);
  readonly totalCount = signal(0);

  constructor() {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.api.list(this.search() || undefined, this.page()).subscribe({
      next: (paged) => {
        this.items.set(paged.items);
        this.totalCount.set(paged.pagination.totalCount);
        this.totalPages.set(Math.max(paged.pagination.totalPages, 1));
        this.loading.set(false);
      },
      error: (err) => {
        const m = extractApiErrorMessage(err);
        this.error.set(m.startsWith('common.') ? this.translate.instant(m) : m);
        this.loading.set(false);
      },
    });
  }

  onSearch(value: string): void {
    this.search.set(value);
    this.page.set(1);
    this.load();
  }

  prevPage(): void {
    if (this.page() > 1) {
      this.page.update((p) => p - 1);
      this.load();
    }
  }

  nextPage(): void {
    if (this.page() < this.totalPages()) {
      this.page.update((p) => p + 1);
      this.load();
    }
  }

  markRead(row: NotificationItem): void {
    if (row.isRead || !this.auth.has(AppPermissions.notificationsUpdate)) return;
    this.api.markRead(row.id).subscribe({
      next: () =>
        this.items.update((rows) => rows.map((r) => (r.id === row.id ? { ...r, isRead: true } : r))),
    });
  }

  markAll(): void {
    this.api.markAllRead().subscribe({
      next: () => this.items.update((rows) => rows.map((r) => ({ ...r, isRead: true }))),
    });
  }
}
