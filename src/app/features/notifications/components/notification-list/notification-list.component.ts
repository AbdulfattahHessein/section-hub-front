import { Component, computed, inject, input, output } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { LanguageService } from '../../../../core/i18n/language.service';
import { LocalizedDatePipe } from '../../../../shared/pipes/localized-date.pipe';
import { NotificationItem } from '../../../../core/notifications/notification.models';

/** One row in the list: either a single notice, or repeats of the same notice folded together. */
interface NotificationGroup {
  key: string;
  latest: NotificationItem;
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

  readonly items = input.required<NotificationItem[]>();

  readonly read = output<NotificationItem>();

  /**
   * Repeated notices of the same kind collapse into one row with a count and the
   * latest time: a person who signed in four times from the same phone should not
   * have to scroll past four identical rows to find an absence warning.
   */
  readonly groups = computed<NotificationGroup[]>(() => {
    const out: NotificationGroup[] = [];
    for (const n of this.items()) {
      const last = out[out.length - 1];
      if (last && last.latest.type === n.type && last.latest.title === n.title) {
        last.count += 1;
        last.read = last.read && n.isRead;
        // The API returns newest first, so the first row of a group is the latest.
        continue;
      }
      out.push({ key: n.id, latest: n, count: 1, read: n.isRead });
    }
    return out;
  });

  /** "١١:٠٢ ص" — the hour the latest notice in the group arrived. */
  timeOf(n: NotificationItem) {
    const d = new Date(n.createdAtUtc);
    if (Number.isNaN(d.getTime())) return '';
    return new Intl.DateTimeFormat(this.lang.lang() === 'ar' ? 'ar-EG' : 'en-US', {
      hour: 'numeric',
      minute: '2-digit',
    }).format(d);
  }

  open(g: NotificationGroup) {
    this.read.emit(g.latest);
  }
}
