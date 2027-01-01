import { Component, OnInit, inject, input, signal } from '@angular/core';
import { map } from 'rxjs';
import { TranslatePipe } from '@ngx-translate/core';
import { Chip } from '@openng/optimus-ui/chip';
import { Message } from '@openng/optimus-ui/message';
import { Panel } from '@openng/optimus-ui/panel';
import { LoadingPanelComponent, LoadingBar } from '../../../../shared/loading/loading-panel.component';
import { Tag } from '@openng/optimus-ui/tag';
import { DashboardService, WeekDetailDto } from '../../services/dashboard.service';
import { MeService } from '../../../student/services/me.service';

/**
 * Section week content — rendered inside an accordion within agenda rows.
 * Loaded once on creation (the row mounts a fresh panel each time it opens).
 * staff=true shows the published/draft badge (TA only) — students never see it.
 * self=true reads the week through /api/me/week-content instead of the staff endpoint, so the
 * student's own row is what fills the panel and no staff permission is needed to open it.
 */
@Component({
  selector: 'app-week-detail',
  imports: [TranslatePipe, LoadingPanelComponent, Tag, Chip, Message, Panel],
  templateUrl: './week-detail.component.html',
  host: { class: 'block' },
})
export class WeekDetailComponent implements OnInit {
  readonly sectionId = input.required<string>();
  readonly weekNumber = input.required<number>();
  readonly staff = input(false);
  /** Read the caller's own section rather than the staff-wide week content. */
  readonly self = input(false);

  private readonly api = inject(DashboardService);
  private readonly me = inject(MeService);
  readonly loading = signal(true);
  readonly detail = signal<WeekDetailDto | null>(null);

  /** The card is a title and two short lines, so its placeholder is uneven on purpose. */
  protected readonly placeholder: LoadingBar[] = [
    { width: '10rem', height: '1rem' },
    { width: '100%', height: '0.75rem' },
    { width: '60%', height: '0.75rem' },
  ];

  ngOnInit() {
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    const week$ = this.self()
      ? this.me
          .weekContent(this.sectionId(), this.weekNumber())
          .pipe(map((week) => week as WeekDetailDto | null))
      : this.api.weekContent(this.sectionId(), this.weekNumber());
    week$.subscribe({
      next: (d) => {
        this.detail.set(d);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
      },
    });
  }

  /** Resource-type translation keys — same keys as the curriculum page. */
  resourceTypeKey(t: number): string {
    switch (t) {
      case 1:
        return 'curriculum.pdf';
      case 2:
        return 'curriculum.slides';
      case 3:
        return 'curriculum.video';
      case 4:
        return 'curriculum.link';
      default:
        return 'curriculum.other';
    }
  }
}
