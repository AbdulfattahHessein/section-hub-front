import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { AppPermissions } from '../../../../core/auth/permissions';
import { HasPermissionDirective } from '../../../../core/auth/has-permission.directive';
import { ShortTimePipe } from '../../../../shared/pipes/short-time.pipe';
import { WeekdayPipe } from '../../../../shared/pipes/weekday.pipe';
import { StatCardComponent } from '../../../../shared/stat-card/stat-card.component';
import { Section } from '../../../sections/models/section.models';
import { SectionsService } from '../../../sections/services/sections.service';
import { nextSlotOccurrences } from '../../../sections/utils/upcoming-slots';
import { DashboardService, StaffDashboard } from '../../services/dashboard.service';

@Component({
  selector: 'app-staff-dashboard',

  imports: [
    RouterLink,
    TranslatePipe,
    HasPermissionDirective,
    StatCardComponent,
    WeekdayPipe,
    ShortTimePipe,
  ],
  templateUrl: './staff-dashboard.component.html',
})
export class StaffDashboardComponent {
  private readonly api = inject(DashboardService);
  private readonly sectionsApi = inject(SectionsService);
  readonly P = AppPermissions;

  readonly data = signal<StaffDashboard | null>(null);
  readonly loading = signal(true);
  readonly sections = signal<Section[]>([]);

  /** المواعيد القادمة مشتقة من الـ slots الثابتة (بتوقيت الجهاز). */
  readonly upcoming = computed(() => nextSlotOccurrences(this.sections(), 5));

  /** عدد المواعيد المتوقعة خلال 7 أيام من النهاردة. */
  readonly thisWeek = computed(() => {
    const now = new Date();
    const limit = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 7);
    const iso = (d: Date) =>
      `${d.getFullYear()}-${`${d.getMonth() + 1}`.padStart(2, '0')}-${`${d.getDate()}`.padStart(2, '0')}`;
    return this.upcoming().filter((o) => o.date <= iso(limit)).length;
  });

  constructor() {
    this.api.staff().subscribe({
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
