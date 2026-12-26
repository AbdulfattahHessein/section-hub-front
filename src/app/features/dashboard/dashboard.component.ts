import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { AuthStore } from '../../core/auth/auth.store';
import { UserType } from '../../core/auth/user-type';
import { NotificationsService } from '../../core/notifications/notifications.service';
import { AdminDashboardComponent } from './components/admin-dashboard/admin-dashboard.component';
import { StaffDashboardComponent } from './components/staff-dashboard/staff-dashboard.component';
import { StudentDashboardComponent } from './components/student-dashboard/student-dashboard.component';

/**
 * Home shell: renders the dashboard matching the user's type.
 */
@Component({
  selector: 'app-dashboard',

  imports: [
    RouterLink,
    AdminDashboardComponent,
    StaffDashboardComponent,
    StudentDashboardComponent,
    TranslatePipe,
  ],
  templateUrl: './dashboard.component.html',
})
export class DashboardComponent {
  readonly store = inject(AuthStore);
  readonly notifications = inject(NotificationsService);

  readonly kind = computed(() => {
    // The Admin role decides first: a system admin is often also a professor, and the
    // admin home is the screen that answers his questions, not a TA's day.
    if (this.store.user()?.roles?.includes('Admin')) return 'admin';

    switch (this.store.user()?.userType) {
      case UserType.Professor:
      case UserType.TeachingAssistant:
        return 'staff';
      case UserType.Student:
        return 'student';
      default:
        return 'admin';
    }
  });

  constructor() {
    this.notifications.refreshUnread();
  }
}
