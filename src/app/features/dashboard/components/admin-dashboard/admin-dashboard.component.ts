import { HttpClient } from '@angular/common/http';
import { Component, effect, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';
import { HasPermissionDirective } from '../../../../core/auth/has-permission.directive';
import { AppPermissions } from '../../../../core/auth/permissions';
import { TranslatePipe } from '@ngx-translate/core';
import { Skeleton } from '@openng/optimus-ui/skeleton';
import { AcademicYearsService } from '../../../academic/services/academic-years.service';
import { AcademicYearStats } from '../../../academic/models/academic.models';
import { PermissionStats } from '../../../roles/models/role.models';
import { PermissionsService } from '../../../roles/services/permissions.service';
import { UserStats } from '../../../users/models/user.models';
import { UsersService } from '../../../users/services/users.service';
import { VenueStats } from '../../../venues/models/venue.models';
import { VenuesService } from '../../../venues/services/venues.service';
import { AcademicContextService } from '../../../../core/academic/academic-context.service';
import { TermOption } from '../../../../core/lookup/lookup.service';

interface QuickLink {
  route: string;
  titleKey: string;
  descKey: string;
  permission: string;
  icon: string;
}

interface DashboardOverview {
  users: UserStats | null;
  venues: VenueStats | null;
  years: AcademicYearStats | null;
  permissions: PermissionStats | null;
}

@Component({
  selector: 'app-admin-dashboard',

  imports: [RouterLink, TranslatePipe, HasPermissionDirective, Skeleton],
  templateUrl: './admin-dashboard.component.html',
})
export class AdminDashboardComponent {
  private readonly usersApi = inject(UsersService);
  private readonly venuesApi = inject(VenuesService);
  private readonly yearsApi = inject(AcademicYearsService);
  private readonly permissionsApi = inject(PermissionsService);
  private readonly http = inject(HttpClient);
  private readonly academic = inject(AcademicContextService);
  readonly P = AppPermissions;
  readonly overview = signal<DashboardOverview | null>(null);

  /** The term snapshot: what the admin needs to see before anything else. */
  readonly termSnapshot = signal<{
    sections: number;
    sessionsThisWeek: number;
    flaggedStudents: number;
    teachingWeeks: number;
  } | null>(null);

  readonly links: QuickLink[] = [
    {
      route: '/academic/years',
      titleKey: 'academic.years',
      descKey: 'dashboard.goAcademic',
      permission: AppPermissions.yearsView,
      icon: 'pi pi-calendar',
    },
    {
      route: '/sections',
      titleKey: 'sections.title',
      descKey: 'dashboard.goSections',
      permission: AppPermissions.sectionsView,
      icon: 'pi pi-th-large',
    },
    {
      route: '/sections/schedule',
      titleKey: 'sections.schedule',
      descKey: 'dashboard.goSchedule',
      permission: AppPermissions.sessionsView,
      icon: 'pi pi-table',
    },
    {
      route: '/curriculum',
      titleKey: 'curriculum.title',
      descKey: 'dashboard.goCurriculum',
      permission: AppPermissions.weeksView,
      icon: 'pi pi-book',
    },
    {
      route: '/grading',
      titleKey: 'grading.gradebook',
      descKey: 'dashboard.goGrading',
      permission: AppPermissions.gradesView,
      icon: 'pi pi-chart-bar',
    },
    {
      route: '/venues',
      titleKey: 'venues.title',
      descKey: 'dashboard.goVenues',
      permission: AppPermissions.venuesView,
      icon: 'pi pi-map-marker',
    },
    {
      route: '/users',
      titleKey: 'users.title',
      descKey: 'dashboard.goUsers',
      permission: AppPermissions.usersView,
      icon: 'pi pi-users',
    },
    {
      route: '/academic/terms',
      titleKey: 'academic.terms',
      descKey: 'dashboard.admin.goTerms',
      permission: AppPermissions.termsView,
      icon: 'pi pi-calendar-plus',
    },
    {
      route: '/settings',
      titleKey: 'nav.settings',
      descKey: 'dashboard.admin.goSettings',
      permission: AppPermissions.attendanceSettings,
      icon: 'pi pi-cog',
    },
  ];

  constructor() {
    // Overview composed from the existing stats endpoints — failures are hidden.
    forkJoin({
      users: this.usersApi.stats().pipe(catchError(() => of(null))),
      venues: this.venuesApi.stats().pipe(catchError(() => of(null))),
      years: this.yearsApi.stats().pipe(catchError(() => of(null))),
      permissions: this.permissionsApi.stats().pipe(catchError(() => of(null))),
    }).subscribe({ next: (s) => this.overview.set(s) });

    // The academic context resolves after the first render, so wait for the term instead of
    // reading it once and losing the snapshot when it is still empty.
    effect(() => {
      const term = this.academic.currentTerm();
      if (term && !this.termSnapshot()) this.loadTermSnapshot(term);
    });
  }

  /**
   * Sections of the current term, sessions inside the current week, and the students past
   * the warning line across the whole faculty — the three numbers an admin opens the app for.
   */
  private loadTermSnapshot(term: TermOption) {
    const start = new Date(term.startDate);
    const today = new Date();
    const currentWeek = Math.floor((today.getTime() - start.getTime()) / 604800000) + 1;

    forkJoin({
      sections: this.http
        .get<{ data: { items?: unknown[]; pagination?: { totalCount?: number } } }>('/api/sections', {
          params: { termId: term.id, page: 1, pageSize: 1 },
        })
        .pipe(catchError(() => of(null))),
      sessions: this.http
        .get<{ data: { termWeek?: number | null; outsideTerm?: boolean }[] }>('/api/sessions', {
          params: { termId: term.id },
        })
        .pipe(catchError(() => of(null))),
      flagged: this.http
        .get<{ data: { students?: unknown[] } }>('/api/attendance/absence-watch/students')
        .pipe(catchError(() => of(null))),
    }).subscribe({
      next: (r) => {
        const rows = r.sessions?.data ?? [];
        this.termSnapshot.set({
          sections:
            r.sections?.data?.pagination?.totalCount ?? r.sections?.data?.items?.length ?? 0,
          sessionsThisWeek: rows.filter((s) => !s.outsideTerm && s.termWeek === currentWeek).length,
          flaggedStudents: r.flagged?.data?.students?.length ?? 0,
          teachingWeeks: Math.max(
            1,
            Math.floor((new Date(term.endDate).getTime() - start.getTime()) / 604800000) + 1,
          ),
        });
      },
      error: () => this.termSnapshot.set(null),
    });
  }
}
