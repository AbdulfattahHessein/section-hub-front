import { Component, effect, inject, signal, untracked } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { HotToastService } from '@ngxpert/hot-toast';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { IconField } from '@openng/optimus-ui/iconfield';
import { InputIcon } from '@openng/optimus-ui/inputicon';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Skeleton } from '@openng/optimus-ui/skeleton';
import { AuthStore } from '../../../../core/auth/auth.store';
import { HasPermissionDirective } from '../../../../core/auth/has-permission.directive';
import { AppPermissions } from '../../../../core/auth/permissions';
import {
  NotificationItem,
  NotificationStats,
} from '../../../../core/notifications/notification.models';
import { NotificationsLiveService } from '../../../../core/notifications/notifications-live.service';
import { NotificationsService } from '../../../../core/notifications/notifications.service';
import { PagerComponent } from '../../../../shared/pager/pager.component';
import { NotificationListComponent } from '../../components/notification-list/notification-list.component';

@Component({
  selector: 'app-notifications-list',

  imports: [
    RouterLink,
    TranslatePipe,
    ButtonDirective,
    IconField,
    InputIcon,
    InputText,
    Skeleton,
    HasPermissionDirective,
    NotificationListComponent,
    PagerComponent,
  ],
  templateUrl: './notifications-list.component.html',
})
export class NotificationsListComponent {
  readonly api = inject(NotificationsService);
  readonly live = inject(NotificationsLiveService);
  private readonly toast = inject(HotToastService);
  private readonly translate = inject(TranslateService);
  private readonly auth = inject(AuthStore);
  readonly P = AppPermissions;
  readonly items = signal<NotificationItem[]>([]);
  readonly loading = signal(false);
  readonly search = signal('');
  readonly filterRead = signal<boolean | null>(null);
  readonly stats = signal<NotificationStats | null>(null);
  readonly statsLoading = signal(false);
  readonly page = signal(1);
  readonly totalPages = signal(1);
  readonly totalCount = signal(0);

  share(part: number) {
    const total = this.stats()?.total ?? 0;
    if (!total) return '0%';
    return `${Math.round((part / total) * 100)}%`;
  }

  constructor() {
    this.loadStats();
    effect(() => {
      this.search();
      this.filterRead();
      this.page.set(1);
      untracked(() => this.load());
    });
  }

  /** Counters are per-user, so search never affects them — they refresh on their own. */
  loadStats() {
    this.statsLoading.set(true);
    this.api.stats().subscribe({
      next: (s) => {
        this.stats.set(s);
        this.statsLoading.set(false);
      },
      error: () => {
        this.statsLoading.set(false);
      },
    });
  }

  /** Reload the list and counters (after marking as read). */
  private refresh() {
    this.load();
    this.loadStats();
  }

  /** Clicking a card toggles the read filter. */
  toggleReadFilter(read: boolean) {
    this.filterRead.update((v) => (v === read ? null : read));
  }

  load() {
    this.loading.set(true);
    this.api
      .list(this.search() || undefined, this.page(), 20, this.filterRead() ?? undefined)
      .subscribe({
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

  goToPage(p: number) {
    if (p !== this.page() && p >= 1 && p <= this.totalPages()) {
      this.page.set(p);
      this.load();
    }
  }

  markRead(row: NotificationItem) {
    if (row.isRead || !this.auth.has(AppPermissions.notificationsUpdate)) return;
    this.api.markRead(row.id).subscribe({
      next: () => this.refresh(),
    });
  }

  markAll() {
    this.api.markAllRead().subscribe({
      next: () => {
        this.toast.success(this.translate.instant('notifications.markedAll'));
        this.refresh();
      },
    });
  }
}
