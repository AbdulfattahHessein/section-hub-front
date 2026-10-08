import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthStore } from '../../core/auth/auth.store';
import { HasPermissionDirective } from '../../core/auth/has-permission.directive';
import { AppPermissions } from '../../core/auth/permissions';
import { TranslatePipe } from '@ngx-translate/core';
import { NotificationsService } from '../notifications/services/notifications.service';

interface QuickLink {
  route: string;
  titleKey: string;
  descKey: string;
  permission: string;
}

@Component({
  selector: 'app-dashboard',

  imports: [RouterLink, TranslatePipe, HasPermissionDirective],
  templateUrl: './dashboard.component.html',
})
export class DashboardComponent {
  readonly store = inject(AuthStore);
  readonly notifications = inject(NotificationsService);

  readonly links: QuickLink[] = [
    {
      route: '/academic/years',
      titleKey: 'academic.years',
      descKey: 'dashboard.goAcademic',
      permission: AppPermissions.yearsView,
    },
    {
      route: '/sections',
      titleKey: 'sections.title',
      descKey: 'dashboard.goSections',
      permission: AppPermissions.sectionsView,
    },
    {
      route: '/sections/schedule',
      titleKey: 'sections.schedule',
      descKey: 'dashboard.goSchedule',
      permission: AppPermissions.sessionsView,
    },
    {
      route: '/curriculum',
      titleKey: 'curriculum.title',
      descKey: 'dashboard.goCurriculum',
      permission: AppPermissions.weeksView,
    },
    {
      route: '/grading',
      titleKey: 'grading.gradebook',
      descKey: 'dashboard.goGrading',
      permission: AppPermissions.gradesView,
    },
    {
      route: '/venues',
      titleKey: 'venues.title',
      descKey: 'dashboard.goVenues',
      permission: AppPermissions.venuesView,
    },
    {
      route: '/users',
      titleKey: 'users.title',
      descKey: 'dashboard.goUsers',
      permission: AppPermissions.usersView,
    },
  ];

  constructor() {
    this.notifications.refreshUnread();
  }
}
