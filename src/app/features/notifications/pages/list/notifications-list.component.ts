import { LoadingPanelComponent } from '../../../../shared/loading/loading-panel.component';
import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { HotToastService } from '@ngxpert/hot-toast';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { IconField } from '@openng/optimus-ui/iconfield';
import { InputIcon } from '@openng/optimus-ui/inputicon';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Paginator, PaginatorState } from '@openng/optimus-ui/paginator';
import { Skeleton } from '@openng/optimus-ui/skeleton';
import { AuthStore } from '../../../../core/auth/auth.store';
import { HasPermissionDirective } from '../../../../core/auth/has-permission.directive';
import { AppPermissions } from '../../../../core/auth/permissions';
import {
  NotificationItem,
  NotificationStats,
  NotificationType,
} from '../../../../core/notifications/notification.models';
import { NotificationsLiveService } from '../../../../core/notifications/notifications-live.service';
import { NotificationsService } from '../../../../core/notifications/notifications.service';
import { NotificationListComponent } from '../../components/notification-list/notification-list.component';

@Component({
  selector: 'app-notifications-list',

  imports: [
    LoadingPanelComponent,
    RouterLink,
    TranslatePipe,
    ButtonDirective,
    IconField,
    InputIcon,
    InputText,
    Paginator,
    Skeleton,
    HasPermissionDirective,
    NotificationListComponent,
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
  /** Which kind of notification the list shows; null is everything. */
  readonly filterType = signal<number | null>(null);

  /**
   * The chips the settings page already implies. Sign-in notices are here because the reader may
   * want to audit them, not because they need attention.
   */
  readonly typeChips = computed(() => {
    this.langChanged();
    return [
      { value: null as number | null, label: this.translate.instant('notifications.types.all') },
      { value: NotificationType.session, label: this.translate.instant('notifications.types.session') },
      {
        value: NotificationType.attendance,
        label: this.translate.instant('notifications.types.attendance'),
      },
      {
        value: NotificationType.curriculum,
        label: this.translate.instant('notifications.types.curriculum'),
      },
      { value: NotificationType.grades, label: this.translate.instant('notifications.types.grades') },
      { value: NotificationType.login, label: this.translate.instant('notifications.types.login') },
    ];
  });

  /**
   * How many notices sit behind a chip, under the term the reader has typed. Null while the
   * counters are still loading, so a chip never shows a number it is about to replace.
   */
  chipCount(value: number | null): number | null {
    const s = this.search() ? this.chipStats() : this.stats();
    if (!s) return null;
    const byType = s.byType ?? {};
    if (value === null) {
      const sum = Object.values(byType).reduce((a, b) => a + b, 0);
      return Object.keys(byType).length ? sum : s.total;
    }
    return byType[String(value)] ?? 0;
  }

  /**
   * The absence alerts are the only items on this page that ask the reader to do something, so
   * they sit above the list instead of scrolling away under a month of sign-in notices.
   */
  readonly pinned = signal<NotificationItem[]>([]);

  /**
   * The two shelves: what needs the reader, and the whole record behind it. Sign-in notices are
   * a record — a row per person per day, counted — so they live on the second shelf instead of
   * pushing the two notices that ask for something off the screen.
   */
  readonly view = signal<'attention' | 'all'>('attention');

  setView(view: 'attention' | 'all') {
    this.view.set(view);
  }

  /** The first shelf is everything except the sign-in record. */
  private excludeLogin() {
    return this.view() === 'attention' && this.filterType() !== NotificationType.login;
  }

  clearSearch() {
    this.search.set('');
  }

  readonly stats = signal<NotificationStats | null>(null);
  /** The same counters under the active search term, for the chips only. */
  readonly chipStats = signal<NotificationStats | null>(null);
  readonly statsLoading = signal(false);
  readonly page = signal(1);
  readonly pageSize = signal(20);
  readonly totalCount = signal(0);

  /** Labels are resolved with `instant`, so re-run when a language file lands. */
  private readonly langChanged = toSignal(this.translate.onLangChange, { initialValue: null });

  share(part: number) {
    const total = this.stats()?.total ?? 0;
    if (!total) return '0%';
    return `${Math.round((part / total) * 100)}%`;
  }

  constructor() {
    this.loadStats();
    this.loadPinned();
    effect(() => {
      this.search();
      this.filterRead();
      this.filterType();
      this.view();
      this.page.set(1);
      // The alerts on top and the folded sign-ins are part of what is on screen, so a term
      // filters them too: searching one student must not leave the other's warning behind.
      untracked(() => {
        this.load();
        this.loadPinned();
        this.loadStats();
      });
    });
  }

  /** Unread attendance alerts, regardless of the chip the reader has selected. */
  private loadPinned() {
    this.api
      .list(this.search() || undefined, 1, 5, false, NotificationType.attendance)
      .subscribe({
        next: (paged) => this.pinned.set(paged.items),
        error: () => this.pinned.set([]),
      });
  }

  setType(value: number | null) {
    // The sign-in notices are the record shelf's own; asking for them there must not land on a
    // shelf that hides them.
    if (value === NotificationType.login) this.view.set('all');
    this.filterType.set(value);
  }

  /**
   * The tile says recorded, not shown: it counts every notice the page holds — the alerts on top
   * and the sign-ins folded into their row — on every chip. Search never affects it.
   */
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

    const term = this.search();
    if (!term) {
      this.chipStats.set(null);
      return;
    }
    this.api.stats(false, false, term).subscribe({
      next: (s) => this.chipStats.set(s),
      error: () => this.chipStats.set(null),
    });
  }

  /** Reload the list and counters (after marking as read). */
  private refresh() {
    this.load();
    this.loadStats();
    this.loadPinned();
  }

  /** Clicking a card toggles the read filter. */
  toggleReadFilter(read: boolean) {
    this.filterRead.update((v) => (v === read ? null : read));
  }

  load() {
    this.loading.set(true);
    this.api
      .list(
        this.search() || undefined,
        this.page(),
        this.pageSize(),
        this.filterRead() ?? undefined,
        this.filterType() ?? undefined,
        true,
        this.excludeLogin(),
      )
      .subscribe({
        next: (paged) => {
          this.items.set(paged.items);
          this.totalCount.set(paged.pagination.totalCount);
          this.loading.set(false);
        },
        error: (err) => {
          this.loading.set(false);
        },
      });
  }

  onPageChange(event: PaginatorState) {
    const pageSize = event.rows ?? this.pageSize();
    const page = Math.floor((event.first ?? 0) / Math.max(pageSize, 1)) + 1;
    if (page === this.page() && pageSize === this.pageSize()) return;
    this.pageSize.set(pageSize);
    this.page.set(page);
    this.load();
  }

  /**
   * Opening a notice reads it. The list is updated in place rather than reloaded, so the row the
   * reader just opened does not jump under them; the counters refresh on their own.
   */
  markRead(row: NotificationItem) {
    if (row.isRead || !this.auth.has(AppPermissions.notificationsUpdate)) return;
    this.items.update((items) =>
      items.map((item) => (item.id === row.id ? { ...item, isRead: true } : item)),
    );
    this.api.markRead(row.id).subscribe({
      next: () => this.loadStats(),
    });
  }

  /** A pinned alert is opened from the block above the list, so it has to clear from both. */
  markPinnedRead(row: NotificationItem) {
    this.markRead(row);
    this.pinned.update((items) => items.filter((item) => item.id !== row.id));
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
