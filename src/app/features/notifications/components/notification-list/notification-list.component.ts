import { Component, computed, inject, input, output, signal } from '@angular/core';
import { Router } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { LanguageService } from '../../../../core/i18n/language.service';
import { NotificationItem } from '../../../../core/notifications/notification.models';
import { toDigits } from '../../../../shared/utils/arabic-count';
import { clockTime, recentStamp } from '../../../../shared/utils/stamp';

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

  imports: [TranslatePipe],
  templateUrl: './notification-list.component.html',
})
export class NotificationListComponent {
  private readonly lang = inject(LanguageService);
  private readonly router = inject(Router);

  /** Groups the reader has opened up. A count of five is a claim; the five rows are the answer. */
  readonly expanded = signal<ReadonlySet<string>>(new Set());

  readonly items = input.required<NotificationItem[]>();

  /**
   * Set when the caller already draws the group row: the list then renders the sign-ins flat,
   * because a fold inside a fold says nothing twice.
   */
  readonly loginsOnly = input(false);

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
    if (this.loginsOnly()) return out;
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

  /** "09:26" — the same 24-hour clock as the rest of the product, on the collapsed row. */
  stampOf(n: NotificationItem) {
    return recentStamp(n.createdAtUtc, new Date(), this.lang.lang());
  }

  /** "09:26" — the hour a single notice arrived, in the expanded rows. */
  timeOf(n: NotificationItem) {
    return clockTime(n.createdAtUtc);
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
