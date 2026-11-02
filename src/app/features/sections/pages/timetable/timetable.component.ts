import { Tab, TabList, TabPanel, TabPanels, Tabs } from '@openng/optimus-ui/tabs';
import { Component, computed, inject, signal } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { AuthStore } from '../../../../core/auth/auth.store';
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
  ],
  templateUrl: './timetable.component.html',
})
export class TimetableComponent {
  private readonly auth = inject(AuthStore);

  /** Panels are created on first visit (`ngTabContent`) and kept afterwards. */
  readonly tab = signal<string | undefined>('ta');
  readonly canViewStudents = computed(() => this.auth.has(AppPermissions.sectionsView));
}
