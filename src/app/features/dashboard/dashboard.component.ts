import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { AuthStore } from '../../core/auth/auth.store';
import { NotificationsService } from '../../core/notifications/notifications.service';
import { AdminDashboardComponent } from './components/admin-dashboard/admin-dashboard.component';

/**
 * The administrator's home. The staff and student homes are their own pages at /staff and
 * /student; this one no longer picks between three dashboards by user type.
 */
@Component({
  selector: 'app-dashboard',

  imports: [RouterLink, AdminDashboardComponent, TranslatePipe],
  templateUrl: './dashboard.component.html',
})
export class DashboardComponent {
  readonly store = inject(AuthStore);
  readonly notifications = inject(NotificationsService);

  constructor() {
    this.notifications.refreshUnread();
  }
}
