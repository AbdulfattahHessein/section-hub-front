import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslatePipe } from '@ngx-translate/core';
import { Select } from '@openng/optimus-ui/select';
import { TableModule } from '@openng/optimus-ui/table';
import { AcademicContextService } from '../../../../../../core/academic/academic-context.service';
import { LookupService, type VenueOption } from '../../../../../../core/lookup/lookup.service';
import type { VenueScheduleRow } from '../../../../models/section.models';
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
  selector: 'app-venue-tab',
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
  templateUrl: './venue-tab.component.html',
})
export class VenueTabComponent {
  private readonly api = inject(TimetableService);
  private readonly lookup = inject(LookupService);
  private readonly academic = inject(AcademicContextService);

  readonly venues = signal<VenueOption[]>([]);
  readonly selectedVenueId = signal<string | null>(null);
  readonly filter = signal(emptyTimeFilter());
  readonly rows = signal<VenueScheduleRow[]>([]);
  readonly loading = signal(false);
  readonly searched = signal(false);

  protected readonly dayKey = dayKeyFn;
  protected readonly shortTime = shortTimeFn;
  protected readonly freshFilter = emptyTimeFilter;

  readonly venueOptions = computed(() =>
    this.venues().map((v) => ({ value: v.id, label: v.name })),
  );

  constructor() {
    this.lookup.venues().subscribe({
      next: (rows) => this.venues.set(rows),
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
    const venueId = this.selectedVenueId();
    if (!venueId || this.loading()) return;
    this.loading.set(true);
    this.api
      .venueSchedule(venueId, toTimetableFilter(this.filter(), this.academic.termId() || undefined))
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
