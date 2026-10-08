import { Component, computed, effect, inject, signal } from '@angular/core';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { AcademicContextService } from '../../../../core/academic/academic-context.service';
import { ViewSwitchComponent } from '../../../../shared/view-switch/view-switch.component';
import { ScheduleDayComponent } from '../../components/schedule-day/schedule-day.component';
import { ScheduleGridComponent } from '../../components/schedule-grid/schedule-grid.component';
import { Slot } from '../../models/section.models';
import { SlotsService } from '../../services/slots.service';

@Component({
  selector: 'app-schedule-list',

  imports: [TranslatePipe, ViewSwitchComponent, ScheduleDayComponent, ScheduleGridComponent],
  templateUrl: './schedule-list.component.html',
})
export class ScheduleListComponent {
  private readonly api = inject(SlotsService);
  private readonly academic = inject(AcademicContextService);
  private readonly translate = inject(TranslateService);
  readonly view = signal<'auto' | 'table' | 'cards'>('auto');

  readonly slots = signal<Slot[]>([]);
  readonly loading = signal(false);
  readonly display = signal<'list' | 'grid'>('grid');

  readonly days = computed(() => {
    const groups = new Map<number, Slot[]>();
    for (const s of this.slots()) {
      const list = groups.get(s.dayOfWeek);
      if (list) list.push(s);
      else groups.set(s.dayOfWeek, [s]);
    }
    return [...groups.entries()].sort((a, b) => a[0] - b[0]);
  });

  constructor() {
    effect(() => {
      this.academic.termId();
      this.load();
    });
  }

  load() {
    this.loading.set(true);
    this.api.list(undefined, this.academic.termId() || undefined).subscribe({
      next: (r) => {
        this.slots.set(r);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
      },
    });
  }
}
