import { Component, computed, inject, input, output, signal } from '@angular/core';
import { Router } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { LanguageService } from '../../../../core/i18n/language.service';
import { LocalizedDatePipe } from '../../../../shared/pipes/localized-date.pipe';
import { NotificationItem } from '../../../../core/notifications/notification.models';
import { toDigits } from '../../../../shared/utils/arabic-count';
import { AR_LOCALE, localeFor } from '../../../../shared/utils/format-locale';

/** One row in the list: either a single notice, or repeats of the same notice folded together. */
interface NotificationGroup {
  key: string;
  latest: NotificationItem;
  /** Every notice in the group, newest first — what the row opens up to. */
  items: NotificationItem[];
  count: number;
  /** True when every notice in the group is read. */
  read: boolean;
}

@Component({
  selector: 'app-notification-list',

  imports: [LocalizedDatePipe, TranslatePipe],
  templateUrl: './notification-list.component.html',
})
export class NotificationListComponent {
  private readonly lang = inject(LanguageService);
  private readonly router = inject(Router);

  /** Groups the reader has opened up. A count of five is a claim; the five rows are the answer. */
  readonly expanded = signal<ReadonlySet<string>>(new Set());

  readonly items = input.required<NotificationItem[]>();

  readonly read = output<NotificationItem>();

  /** The one title the feed never leads with: a sign-in says nothing needs doing. */
  private static readonly LOGIN_TITLE = 'تسجيل دخول جديد';

  readonly loginOpen = signal(false);

  readonly loginItems = computed(() =>
    this.items().filter((n) => n.title === NotificationListComponent.LOGIN_TITLE)
  );

  /** "١٩" — the count alone, in the digits the page is written in. */
  readonly loginCount = computed(() => toDigits(this.loginItems().length));

  toggleLogin() {
    this.loginOpen.update((open) => !open);
  }

  /**
   * Repeated notices of the same kind collapse into one row with a count and the
   * latest time: a person who signed in four times from the same phone should not
   * have to scroll past four identical rows to find an absence warning.
   */
  readonly groups = computed<NotificationGroup[]>(() => {
    const out: NotificationGroup[] = [];
    for (const n of this.items()) {
      // A sign-in is not news a TA has to act on; the sign-ins fold into one line below.
      if (n.title === NotificationListComponent.LOGIN_TITLE) continue;
      const last = out[out.length - 1];
      if (last && last.latest.type === n.type && last.latest.title === n.title) {
        last.items.push(n);
        last.count += 1;
        last.read = last.read && n.isRead;
        // The API returns newest first, so the first row of a group is the latest.
        continue;
      }
      out.push({ key: n.id, latest: n, items: [n], count: 1, read: n.isRead });
    }
    return out;
  });

  /** "١١:٠٢ ص" — the hour the latest notice in the group arrived. */
  timeOf(n: NotificationItem) {
    const d = new Date(n.createdAtUtc);
    if (Number.isNaN(d.getTime())) return '';
    return new Intl.DateTimeFormat(localeFor(this.lang.lang()), {
      hour: 'numeric',
      minute: '2-digit',
    }).format(d);
  }

  isExpanded(g: NotificationGroup) {
    return this.expanded().has(g.key);
  }

  /** A folded row opens; a single notice is itself the destination. */
  open(g: NotificationGroup) {
    if (g.count > 1) {
      this.expanded.update((set) => {
        const next = new Set(set);
        if (next.has(g.key)) next.delete(g.key);
        else next.add(g.key);
        return next;
      });
      return;
    }
    this.activate(g.latest);
  }

  /**
   * Opening a notice means reading it: the row is marked read as it is followed, so the badge
   * counts what has not been seen rather than what has not been cleared.
   */
  activate(n: NotificationItem) {
    this.read.emit(n);
    if (n.route) void this.router.navigateByUrl(n.route);
  }
}
