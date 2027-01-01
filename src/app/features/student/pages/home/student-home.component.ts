import { Component, inject } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { AuthStore } from '../../../../core/auth/auth.store';
import { HomeHeaderComponent } from '../../../../core/layout/home-header/home-header.component';
import { NotificationsService } from '../../../../core/notifications/notifications.service';
import { StudentDashboardComponent } from '../../../dashboard/components/student-dashboard/student-dashboard.component';

/** The student's home: their day, their absence and their latest grades. Nothing else. */
@Component({
  selector: 'app-student-home',
  imports: [HomeHeaderComponent, StudentDashboardComponent, TranslatePipe],
  templateUrl: './student-home.component.html',
})
export class StudentHomeComponent {
  readonly store = inject(AuthStore);
  readonly notifications = inject(NotificationsService);

  constructor() {
    this.notifications.refreshUnread();
  }
}
