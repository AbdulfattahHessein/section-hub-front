import { Component, computed, inject, signal } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { AuthStore } from '../../../../core/auth/auth.store';
import { AppPermissions } from '../../../../core/auth/permissions';
import { FreeTabComponent } from './tabs/free-tab/free-tab.component';
import { LiveTabComponent } from './tabs/live-tab/live-tab.component';
import { StudentTabComponent } from './tabs/student-tab/student-tab.component';
import { TaTabComponent } from './tabs/ta-tab/ta-tab.component';
import { VenueTabComponent } from './tabs/venue-tab/venue-tab.component';

type Tab = 'ta' | 'venue' | 'student' | 'live' | 'free';

@Component({
  selector: 'app-timetable',
  imports: [
    TranslatePipe,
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

  readonly tab = signal<Tab>('ta');
  readonly canViewStudents = computed(() => this.auth.has(AppPermissions.sectionsView));
}
