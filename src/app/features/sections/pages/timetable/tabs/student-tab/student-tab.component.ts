import { Component, effect, inject, signal, untracked } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { TableModule } from '@openng/optimus-ui/table';
import { AcademicContextService } from '../../../../../../core/academic/academic-context.service';
import type { StudentScheduleRow } from '../../../../models/section.models';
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
import { StudentSearchComponent } from '../../components/student-search/student-search.component';
import { TimeFieldsComponent } from '../../components/time-fields/time-fields.component';
import { TimetableActionsComponent } from '../../components/timetable-actions/timetable-actions.component';

@Component({
  selector: 'app-student-tab',
  imports: [
    TranslatePipe,
    TableModule,
    StudentSearchComponent,
    TimeFieldsComponent,
    TimetableActionsComponent,
    SearchResultsComponent,
    StatusBadgesComponent,
  ],
  templateUrl: './student-tab.component.html',
})
export class StudentTabComponent {
  private readonly api = inject(TimetableService);
  private readonly academic = inject(AcademicContextService);

  readonly selectedStudentId = signal<string | null>(null);
  readonly filter = signal(emptyTimeFilter());
  readonly rows = signal<StudentScheduleRow[]>([]);
  readonly loading = signal(false);
  readonly searched = signal(false);

  protected readonly dayKey = dayKeyFn;
  protected readonly shortTime = shortTimeFn;
  protected readonly freshFilter = emptyTimeFilter;

  constructor() {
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
    const studentId = this.selectedStudentId();
    if (!studentId || this.loading()) return;
    this.loading.set(true);
    this.api
      .studentSchedule(
        studentId,
        toTimetableFilter(this.filter(), this.academic.termId() || undefined),
      )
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
