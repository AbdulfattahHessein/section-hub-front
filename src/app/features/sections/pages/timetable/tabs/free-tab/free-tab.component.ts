import { Component, effect, inject, signal, untracked } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { InputText } from '@openng/optimus-ui/inputtext';
import { TableModule } from '@openng/optimus-ui/table';
import { AcademicContextService } from '../../../../../../core/academic/academic-context.service';
import { VenueType } from '../../../../../venues/models/venue.models';
import type { FreeVenue } from '../../../../models/section.models';
import { TimetableService } from '../../../../services/timetable.service';
import { dayKey as dayKeyFn, venueTypeKey as venueTypeKeyFn } from '../../timetable.helpers';
import { SearchResultsComponent } from '../../components/search-results/search-results.component';

@Component({
  selector: 'app-free-tab',
  imports: [TableModule, TranslatePipe, ButtonDirective, InputText, SearchResultsComponent],
  templateUrl: './free-tab.component.html',
})
export class FreeTabComponent {
  private readonly api = inject(TimetableService);
  private readonly academic = inject(AcademicContextService);

  readonly weekDays = [0, 1, 2, 3, 4, 5, 6];
  readonly freeDays = signal<number[]>([new Date().getDay()]);
  readonly freeStart = signal('08:00');
  readonly freeEnd = signal('18:00');
  readonly freeType = signal<VenueType | null>(null);
  readonly freeMinCapacity = signal('');
  readonly rows = signal<FreeVenue[]>([]);
  readonly loading = signal(false);
  readonly searched = signal(false);

  protected readonly dayKey = dayKeyFn;
  protected readonly venueTypeKey = venueTypeKeyFn;

  constructor() {
    effect(() => {
      this.academic.termId();
      if (!this.searched()) return;
      untracked(() => this.search());
    });
  }

  toggleFreeDay(d: number) {
    this.freeDays.update((days) =>
      days.includes(d) ? days.filter((x) => x !== d) : [...days, d].sort(),
    );
  }

  search() {
    if (this.loading() || this.freeDays().length === 0 || !this.freeStart() || !this.freeEnd())
      return;
    this.loading.set(true);
    const minCap = Number(this.freeMinCapacity());
    this.api
      .freeVenues({
        days: this.freeDays(),
        start: this.freeStart(),
        end: this.freeEnd(),
        termId: this.academic.termId() || undefined,
        venueType: this.freeType() ?? undefined,
        minCapacity: this.freeMinCapacity().trim() && minCap >= 0 ? minCap : undefined,
      })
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
