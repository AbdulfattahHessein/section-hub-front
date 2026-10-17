import { Component, computed, effect, inject, signal } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { AcademicContextService } from '../../../../core/academic/academic-context.service';
import { ShortTimePipe } from '../../../../shared/pipes/short-time.pipe';
import { WeekdayPipe } from '../../../../shared/pipes/weekday.pipe';
import { StatCardComponent } from '../../../../shared/stat-card/stat-card.component';
import { Slot } from '../../../sections/models/section.models';
import { SlotsService } from '../../../sections/services/slots.service';
import { nextSlotOccurrencesFromSlots } from '../../../sections/utils/upcoming-slots';
import { DashboardService, StudentDashboard } from '../../services/dashboard.service';

@Component({
  selector: 'app-student-dashboard',

  imports: [TranslatePipe, StatCardComponent, WeekdayPipe, ShortTimePipe],
  templateUrl: './student-dashboard.component.html',
})
export class StudentDashboardComponent {
  readonly data = signal<StudentDashboard | null>(null);
  readonly loading = signal(true);
  readonly slots = signal<Slot[]>([]);

  /** المواعيد القادمة مشتقة من الـ slots الثابتة (بتوقيت الجهاز). */
  readonly upcoming = computed(() => nextSlotOccurrencesFromSlots(this.slots(), 5));

  constructor(
    private readonly api: DashboardService,
    private readonly slotsApi: SlotsService,
    private readonly academic: AcademicContextService,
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
    effect(() => {
      this.academic.termId();
      this.loadSlots();
    });
  }

  private loadSlots() {
    this.slotsApi.list(undefined, this.academic.termId() || undefined).subscribe({
      next: (rows) => this.slots.set(rows),
    });
  }
}
