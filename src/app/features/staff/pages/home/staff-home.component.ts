import { Component, inject } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { AuthStore } from '../../../../core/auth/auth.store';
import { HomeHeaderComponent } from '../../../../core/layout/home-header/home-header.component';
import { NotificationsService } from '../../../../core/notifications/notifications.service';
import { StaffDashboardComponent } from '../../../dashboard/components/staff-dashboard/staff-dashboard.component';

/**
 * The staff home: the teaching day, the sessions nobody marked and the students near the limit.
 * A TA and a doctor open the same page because it answers the same question for both.
 */
@Component({
  selector: 'app-staff-home',
  imports: [HomeHeaderComponent, StaffDashboardComponent, TranslatePipe],
  templateUrl: './staff-home.component.html',
})
export class StaffHomeComponent {
  readonly store = inject(AuthStore);
  readonly notifications = inject(NotificationsService);

  constructor() {
    this.notifications.refreshUnread();
  }
}
