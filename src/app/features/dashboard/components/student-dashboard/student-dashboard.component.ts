import { Component, computed, inject, signal } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { ShortTimePipe } from '../../../../shared/pipes/short-time.pipe';
import { WeekdayPipe } from '../../../../shared/pipes/weekday.pipe';
import { StatCardComponent } from '../../../../shared/stat-card/stat-card.component';
import { Section } from '../../../sections/models/section.models';
import { SectionsService } from '../../../sections/services/sections.service';
import { nextSlotOccurrences } from '../../../sections/utils/upcoming-slots';
import { DashboardService, StudentDashboard } from '../../services/dashboard.service';

@Component({
  selector: 'app-student-dashboard',

  imports: [TranslatePipe, StatCardComponent, WeekdayPipe, ShortTimePipe],
  templateUrl: './student-dashboard.component.html',
})
export class StudentDashboardComponent {
  readonly data = signal<StudentDashboard | null>(null);
  readonly loading = signal(true);
  readonly sections = signal<Section[]>([]);

  /** المواعيد القادمة مشتقة من الـ slots الثابتة (بتوقيت الجهاز). */
  readonly upcoming = computed(() => nextSlotOccurrences(this.sections(), 5));

  constructor(
    private readonly api: DashboardService,
    private readonly sectionsApi: SectionsService,
  ) {
    this.api.student().subscribe({
      next: (d) => {
        this.data.set(d);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
      },
    });
    this.sectionsApi.list().subscribe({ next: (rows) => this.sections.set(rows) });
  }
}
