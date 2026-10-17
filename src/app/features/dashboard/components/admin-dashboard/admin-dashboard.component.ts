import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';
import { AuthStore } from '../../../../core/auth/auth.store';
import { HasPermissionDirective } from '../../../../core/auth/has-permission.directive';
import { AppPermissions } from '../../../../core/auth/permissions';
import { TranslatePipe } from '@ngx-translate/core';
import { StatCardComponent } from '../../../../shared/stat-card/stat-card.component';
import { AcademicYearsService } from '../../../academic/services/academic-years.service';
import { AcademicYearStats } from '../../../academic/models/academic.models';
import { NotificationsService } from '../../../notifications/services/notifications.service';
import { PermissionStats } from '../../../roles/models/role.models';
import { PermissionsService } from '../../../roles/services/permissions.service';
import { UserStats } from '../../../users/models/user.models';
import { UsersService } from '../../../users/services/users.service';
import { VenueStats } from '../../../venues/models/venue.models';
import { VenuesService } from '../../../venues/services/venues.service';

interface QuickLink {
  route: string;
  titleKey: string;
  descKey: string;
  permission: string;
}

interface DashboardOverview {
  users: UserStats | null;
  venues: VenueStats | null;
  years: AcademicYearStats | null;
  permissions: PermissionStats | null;
}

@Component({
  selector: 'app-admin-dashboard',

  imports: [RouterLink, TranslatePipe, HasPermissionDirective, StatCardComponent],
  templateUrl: './admin-dashboard.component.html',
})
export class AdminDashboardComponent {
  readonly store = inject(AuthStore);
  readonly notifications = inject(NotificationsService);
  private readonly usersApi = inject(UsersService);
  private readonly venuesApi = inject(VenuesService);
  private readonly yearsApi = inject(AcademicYearsService);
  private readonly permissionsApi = inject(PermissionsService);
  readonly P = AppPermissions;
  readonly overview = signal<DashboardOverview | null>(null);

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
    // Overview composed from the existing stats endpoints — failures are hidden.
    forkJoin({
      users: this.usersApi.stats().pipe(catchError(() => of(null))),
      venues: this.venuesApi.stats().pipe(catchError(() => of(null))),
      years: this.yearsApi.stats().pipe(catchError(() => of(null))),
      permissions: this.permissionsApi.stats().pipe(catchError(() => of(null))),
    }).subscribe({ next: (s) => this.overview.set(s) });
  }
}
