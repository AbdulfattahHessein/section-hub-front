import { Component, computed, effect, inject, signal } from '@angular/core';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { ViewSwitchComponent } from '../../../../shared/view-switch/view-switch.component';
import { AcademicContextService } from '../../../../core/academic/academic-context.service';
import { extractApiErrorMessage } from '../../../../core/api/api-error';
import { Slot } from '../../models/section.models';
import { SlotsService } from '../../services/slots.service';
import { ScheduleDayComponent } from '../../components/schedule-day/schedule-day.component';

@Component({
  selector: 'app-schedule-list',
  standalone: true,
  imports: [TranslatePipe, ViewSwitchComponent, ScheduleDayComponent],
  templateUrl: './schedule-list.component.html',
})
export class ScheduleListComponent {
  private readonly api = inject(SlotsService);
  private readonly academic = inject(AcademicContextService);
  private readonly translate = inject(TranslateService);
  readonly view = signal<'auto' | 'table' | 'cards'>('auto');

  readonly slots = signal<Slot[]>([]);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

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

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.api.list(undefined, this.academic.termId() || undefined).subscribe({
      next: (r) => {
        this.slots.set(r);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(this.msg(err));
        this.loading.set(false);
      },
    });
  }

  private msg(err: unknown): string {
    const m = extractApiErrorMessage(err);
    return m.startsWith('common.') ? this.translate.instant(m) : m;
  }
}




