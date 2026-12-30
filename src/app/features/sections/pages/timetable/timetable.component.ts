import { Tab, TabList, TabPanel, TabPanels, Tabs } from '@openng/optimus-ui/tabs';
import { Component, computed, effect, inject, signal } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { AcademicContextService } from '../../../../core/academic/academic-context.service';
import { AuthStore } from '../../../../core/auth/auth.store';
import { LookupService } from '../../../../core/lookup/lookup.service';
import { TermEmptyComponent } from '../../../../shared/empty/term-empty.component';
import { AppPermissions } from '../../../../core/auth/permissions';
import { FreeTabComponent } from './tabs/free-tab/free-tab.component';
import { LiveTabComponent } from './tabs/live-tab/live-tab.component';
import { StudentTabComponent } from './tabs/student-tab/student-tab.component';
import { TaTabComponent } from './tabs/ta-tab/ta-tab.component';
import { VenueTabComponent } from './tabs/venue-tab/venue-tab.component';

@Component({
  selector: 'app-timetable',
  imports: [
    TranslatePipe,
    Tab,
    TabPanels,
    TabList,
    TabPanel,
    Tabs,
    TaTabComponent,
    VenueTabComponent,
    StudentTabComponent,
    LiveTabComponent,
    FreeTabComponent,
    TermEmptyComponent,
  ],
  templateUrl: './timetable.component.html',
})
export class TimetableComponent {
  private readonly auth = inject(AuthStore);
  private readonly academic = inject(AcademicContextService);
  private readonly lookup = inject(LookupService);

  /**
   * A term with no courses has no timetable to search: the tabs would each open on an empty
   * search with a bare «لا توجد بيانات», which reads as a broken page rather than an empty term.
   */
  readonly termHasNoOfferings = signal(false);

  constructor() {
    effect(() => {
      const term = this.academic.termId();
      this.lookup.offerings(term ? { termId: term } : undefined).subscribe({
        next: (rows) => this.termHasNoOfferings.set(rows.length === 0),
        error: () => this.termHasNoOfferings.set(false),
      });
    });
  }

  /** Panels are created on first visit (`ngTabContent`) and kept afterwards. */
  readonly tab = signal<string | undefined>('ta');
  readonly canViewStudents = computed(() => this.auth.has(AppPermissions.sectionsView));
}
