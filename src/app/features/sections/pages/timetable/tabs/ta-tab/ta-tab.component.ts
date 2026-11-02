import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslatePipe } from '@ngx-translate/core';
import { Select } from '@openng/optimus-ui/select';
import { TableModule } from '@openng/optimus-ui/table';
import { AcademicContextService } from '../../../../../../core/academic/academic-context.service';
import { LookupService, type PersonOption } from '../../../../../../core/lookup/lookup.service';
import { UserType } from '../../../../../../core/auth/user-type';
import type { TaScheduleRow } from '../../../../models/section.models';
import { TimetableService } from '../../../../services/timetable.service';
import {
  applyNowFilter,
  dayKey as dayKeyFn,
  emptyTimeFilter,
  shortTime as shortTimeFn,
  toTimetableFilter,
} from '../../timetable.helpers';
import { SearchResultsComponent } from '../../components/search-results/search-results.component';
import { StatusBadgesComponent } from '../../components/status-badges/status-badges.component';
import { TimeFieldsComponent } from '../../components/time-fields/time-fields.component';
import { TimetableActionsComponent } from '../../components/timetable-actions/timetable-actions.component';

@Component({
  selector: 'app-ta-tab',
  imports: [
    TableModule,
    FormsModule,
    TranslatePipe,
    Select,
    TimeFieldsComponent,
    TimetableActionsComponent,
    SearchResultsComponent,
    StatusBadgesComponent,
  ],
  templateUrl: './ta-tab.component.html',
})
export class TaTabComponent {
  private readonly api = inject(TimetableService);
  private readonly lookup = inject(LookupService);
  private readonly academic = inject(AcademicContextService);

  readonly tas = signal<PersonOption[]>([]);
  readonly selectedTaId = signal<string | null>(null);
  readonly filter = signal(emptyTimeFilter());
  readonly rows = signal<TaScheduleRow[]>([]);
  readonly loading = signal(false);
  readonly searched = signal(false);

  protected readonly dayKey = dayKeyFn;
  protected readonly shortTime = shortTimeFn;
  protected readonly freshFilter = emptyTimeFilter;

  readonly taOptions = computed(() =>
    this.tas().map((t) => ({ value: t.id, label: `${t.name} — ${t.email}` })),
  );

  constructor() {
    this.lookup.people({ userType: UserType.TeachingAssistant }).subscribe({
      next: (rows) => this.tas.set(rows),
    });
    effect(() => {
      this.academic.termId();
      if (!this.searched()) return;
      untracked(() => this.search());
    });
  }

  setNow() {
    this.filter.set(applyNowFilter());
    this.search();
  }

  search() {
    const taId = this.selectedTaId();
    if (!taId || this.loading()) return;
    this.loading.set(true);
    this.api
      .taSchedule(taId, toTimetableFilter(this.filter(), this.academic.termId() || undefined))
      .subscribe({
        next: (rows) => {
          this.rows.set(rows);
          this.loading.set(false);
          this.searched.set(true);
        },
        error: () => this.loading.set(false),
      });
  }
}
