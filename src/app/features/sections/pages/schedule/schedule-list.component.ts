import { Component, computed, inject, signal } from '@angular/core';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { extractApiErrorMessage } from '../../../../core/api/api-error';
import { LocalizedDatePipe } from '../../../../shared/pipes/localized-date.pipe';
import { Session, SessionStatus } from '../../models/section.models';
import { SessionsService } from '../../services/sessions.service';

const weekdayKeys = [
  'days.sunday',
  'days.monday',
  'days.tuesday',
  'days.wednesday',
  'days.thursday',
  'days.friday',
  'days.saturday',
];

@Component({
  selector: 'app-schedule-list',
  standalone: true,
  imports: [TranslatePipe, LocalizedDatePipe],
  templateUrl: './schedule-list.component.html',
  styleUrl: './schedule-list.component.css',
})
export class ScheduleListComponent {
  private readonly api = inject(SessionsService);
  private readonly translate = inject(TranslateService);

  readonly sessions = signal<Session[]>([]);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

  readonly days = computed(() => {
    const groups = new Map<string, Session[]>();
    for (const s of this.sessions()) {
      const list = groups.get(s.date);
      if (list) list.push(s);
      else groups.set(s.date, [s]);
    }
    return [...groups.entries()];
  });

  constructor() {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.api.list().subscribe({
      next: (r) => {
        this.sessions.set(r);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(this.msg(err));
        this.loading.set(false);
      },
    });
  }

  dayKey(date: string): string {
    return weekdayKeys[new Date(date + 'T00:00').getDay()];
  }

  statusKey(s: SessionStatus): string {
    switch (s) {
      case SessionStatus.Scheduled: return 'sections.scheduled';
      case SessionStatus.Rescheduled: return 'sections.rescheduled';
      case SessionStatus.Cancelled: return 'sections.cancelled';
      case SessionStatus.CancelledDueToHoliday: return 'sections.holiday';
      case SessionStatus.Makeup: return 'sections.makeup';
      case SessionStatus.Completed: return 'sections.completed';
    }
  }

  statusBadge(s: SessionStatus): string {
    switch (s) {
      case SessionStatus.Scheduled: return 'badge-indigo';
      case SessionStatus.Rescheduled: return 'badge-amber';
      case SessionStatus.Cancelled:
      case SessionStatus.CancelledDueToHoliday: return 'badge-red';
      case SessionStatus.Makeup: return 'badge-amber';
      case SessionStatus.Completed: return 'badge-green';
    }
  }

  shortTime(t: string): string {
    return t.slice(0, 5);
  }

  private msg(err: unknown): string {
    const m = extractApiErrorMessage(err);
    return m.startsWith('common.') ? this.translate.instant(m) : m;
  }
}
