import { LoadingPanelComponent } from '../../../../shared/loading/loading-panel.component';
import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { Message } from '@openng/optimus-ui/message';
import { Skeleton } from '@openng/optimus-ui/skeleton';
import { Tag } from '@openng/optimus-ui/tag';
import { AttendanceStatusPipe } from '../../../../shared/pipes/attendance-status.pipe';
import { LocalizedDatePipe } from '../../../../shared/pipes/localized-date.pipe';
import { SessionStatusPipe } from '../../../../shared/pipes/session-status.pipe';
import { ShortTimePipe } from '../../../../shared/pipes/short-time.pipe';
import { WeekdayPipe } from '../../../../shared/pipes/weekday.pipe';
import {
  attendanceStatusSeverity,
  type TagSeverity,
} from '../../../../shared/utils/attendance-status';
import { SessionStatus } from '../../../../shared/models/sections.enums';
import { sessionStatusSeverity } from '../../../../shared/utils/session-status';
import { MySection } from '../../models/section.models';
import { SectionsService } from '../../services/sections.service';

/**
 * One section as the student sitting in it sees it: when it meets, who teaches it, and the
 * student's own row on every session.
 *
 * Read-only by construction: there is no roster here, no marking control and no staff action,
 * because the endpoint behind it returns only the caller's own data. The absence banner is the
 * reason the page exists — the warning reaches the student where the absence is.
 */
@Component({
  selector: 'app-my-section',

  imports: [
    LoadingPanelComponent,
    RouterLink,
    TranslatePipe,
    Message,
    Skeleton,
    Tag,
    AttendanceStatusPipe,
    SessionStatusPipe,
    WeekdayPipe,
    ShortTimePipe,
    LocalizedDatePipe,
  ],
  templateUrl: './my-section.component.html',
})
export class MySectionComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly api = inject(SectionsService);

  readonly loading = signal(true);
  readonly failed = signal(false);
  readonly data = signal<MySection | null>(null);

  readonly standing = computed(() => this.data()?.standing ?? null);
  readonly sessions = computed(() => this.data()?.sessions ?? []);

  readonly SessionStatus = SessionStatus;
  readonly statusSeverity = attendanceStatusSeverity;
  readonly sessionSeverity = sessionStatusSeverity;

  constructor() {
    this.load();
  }

  /** Also the retry target, so a slow section can be asked for again without a reload. */
  load() {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) {
      this.failed.set(true);
      this.loading.set(false);
      return;
    }
    this.loading.set(true);
    this.failed.set(false);
    this.api.mySection(id).subscribe({
      next: (d) => {
        this.data.set(d);
        this.loading.set(false);
      },
      error: () => {
        this.failed.set(true);
        this.loading.set(false);
      },
    });
  }

  /** Absence tone for the standing card. */
  readonly absentTone = computed(() =>
    (this.standing()?.absent ?? 0) > 0 ? 'var(--tone-error-text)' : 'var(--tone-success-text)',
  );

  readonly rateTone = computed(() => {
    const rate = this.standing()?.rate ?? 0;
    if (rate >= 75) return 'var(--tone-success-text)';
    return rate === 0 ? 'var(--p-text-color)' : 'var(--tone-error-text)';
  });

  severityOf(level: 'warning' | 'denial'): TagSeverity {
    return level === 'denial' ? 'danger' : 'warn';
  }
}
