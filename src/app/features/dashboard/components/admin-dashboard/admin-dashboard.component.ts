import { HttpClient } from '@angular/common/http';
import { AR_SESSIONS, arabicCount } from '../../../../shared/utils/arabic-count';
import { Component, computed, effect, inject, signal } from '@angular/core';
import { environment } from '../../../../../environments/environment';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { RouterLink } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';
import { HasPermissionDirective } from '../../../../core/auth/has-permission.directive';
import { AppPermissions } from '../../../../core/auth/permissions';
import { TranslatePipe } from '@ngx-translate/core';
import { Skeleton } from '@openng/optimus-ui/skeleton';
import { LocalizedDatePipe } from '../../../../shared/pipes/localized-date.pipe';
import { toArabicDigits } from '../../../../shared/utils/arabic-count';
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

  imports: [
    RouterLink,
    TranslatePipe,
    HasPermissionDirective,
    Skeleton,
    LocalizedDatePipe,
    ButtonDirective,
  ],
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

  /** The recompute pass: a seed or an import writes rows with no crossing, so the warnings it
   *  implies have to be sent on purpose. */
  readonly recomputingWarnings = signal(false);
  /** "sent|already" for the last pass the button ran, so both numbers reach the card. */
  readonly warningsResult = signal<string | null>(null);
  readonly warningsFailed = signal(false);

  /** The weekly job as the server reports it: when it next runs, when it last ran. */
  readonly warningSchedule = signal<{
    day: string;
    hourLocal: number;
    timeZone: string;
    nextRunAt: string;
    lastRunOn: string | null;
    lastRunAt: string | null;
    lastSent: number;
    lastTrigger: string | null;
  } | null>(null);
  readonly scheduleRunning = signal(false);
  readonly scheduleResult = signal<string | null>(null);

  /**
   * Whether the term snapshot has had its answer — loaded, failed, or found no term.
   * The block that holds it is drawn only once this is true, because it sits above the
   * quick links: drawing them first and inserting the term block later shoved them down
   * the page while the reader was already looking at them.
   */
  readonly termSettled = signal(false);

  /** The term snapshot: what the admin needs to see before anything else. */
  readonly termSnapshot = signal<{
    sections: number;
    sessionsThisWeek: number;
    pendingApproval: number;
    flaggedStudents: number;
    weeks: number;
    termStart: string;
    termEnd: string;
    termEnded: boolean;
    lastSession: { courseTitle?: string; courseCode: string; sectionNumber: string; date: string } | null;
  } | null>(null);

  /** The tiles' counts, written the way Arabic says them (سكشن واحد، ١٨ سكشن، أسبوعين…). */
  readonly sectionsText = computed(() => toArabicDigits(this.termSnapshot()?.sections ?? 0));
  readonly weeksText = computed(() => toArabicDigits(this.termSnapshot()?.weeks ?? 0));
  readonly flaggedText = computed(() => toArabicDigits(this.termSnapshot()?.flaggedStudents ?? 0));
  readonly pendingApprovalText = computed(() =>
    arabicCount(this.termSnapshot()?.pendingApproval ?? 0, AR_SESSIONS),
  );

  readonly links: QuickLink[] = [
    {
      route: '/academic/terms',
      titleKey: 'academic.terms',
      descKey: 'dashboard.admin.goTerms',
      permission: AppPermissions.termsView,
      icon: 'pi pi-calendar',
    },
    {
      route: '/users',
      titleKey: 'users.title',
      descKey: 'dashboard.goUsers',
      permission: AppPermissions.usersView,
      icon: 'pi pi-users',
    },
    {
      route: '/sections',
      titleKey: 'sections.title',
      descKey: 'dashboard.goSections',
      permission: AppPermissions.sectionsView,
      icon: 'pi pi-th-large',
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
    this.loadWarningSchedule();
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
      if (term) {
        if (!this.termSnapshot()) this.loadTermSnapshot(term);
        return;
      }
      // No term selected: once the term list itself has loaded there is nothing to wait for.
      if (this.academic.yearTerms().length > 0) this.termSettled.set(true);
    });

    // A context that never resolves must not leave the dashboard on skeletons for ever.
    // Long enough that the term snapshot's own requests finish first: settling early is
    // what let the term block be inserted above the quick links after they were drawn.
    setTimeout(() => this.termSettled.set(true), 10000);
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
      termWeeks: this.http
        .get<{ data: { weekNumber: number; isTeaching: boolean }[] }>(
          `/api/terms/${term.id}/weeks`,
        )
        .pipe(catchError(() => of(null))),
      staff: this.http
        .get<{
          data: {
            pendingAttendanceCount?: number;
            lastSession?: {
              courseCode: string;
              sectionNumber: string;
              date: string;
            } | null;
          };
        }>('/api/dashboard/staff')
        .pipe(catchError(() => of(null))),
    }).subscribe({
      next: (r) => {
        const rows = r.sessions?.data ?? [];
        const weeks = (r.termWeeks?.data ?? []).filter((w) => w.isTeaching).length;
        this.termSnapshot.set({
          sections:
            r.sections?.data?.pagination?.totalCount ?? r.sections?.data?.items?.length ?? 0,
          sessionsThisWeek: rows.filter((s) => !s.outsideTerm && s.termWeek === currentWeek).length,
          flaggedStudents: r.flagged?.data?.students?.length ?? 0,
          // The teaching weeks the absence figures are measured against: the term's own
          // calendar, minus the weeks marked as something other than teaching.
          weeks: weeks,
          termStart: term.startDate,
          termEnd: term.endDate,
          termEnded: today > new Date(term.endDate),
          lastSession: r.staff?.data?.lastSession ?? null,
          // Faculty-wide, from the same rule the session chips use: past its date, not approved.
          pendingApproval: r.staff?.data?.pendingAttendanceCount ?? 0,
        });
        this.termSettled.set(true);
      },
      error: () => {
        this.termSnapshot.set(null);
        this.termSettled.set(true);
      },
    });
  }

  /** Send the absence warnings the current numbers justify; the endpoint is idempotent. */
  recomputeWarnings() {
    if (this.recomputingWarnings()) return;

    this.recomputingWarnings.set(true);
    this.warningsResult.set(null);
    this.warningsFailed.set(false);

    this.http
      .post<{ data: { warningsSent: number } }>(
        `${environment.apiBaseUrl}/api/attendance/warnings/recompute`,
        {},
      )
      .subscribe({
        next: (res) => {
          this.recomputingWarnings.set(false);
          const d: any = res?.data ?? res;
          this.warningsResult.set(
            d && typeof d.warningsSent === 'number'
              ? `${d.warningsSent}|${d.alreadyWarned ?? 0}`
              : null,
          );
        },
        error: () => {
          this.recomputingWarnings.set(false);
          this.warningsFailed.set(true);
        },
      });
  }

  /** Arabic-Indic digits for the counts the card shows next to Arabic words. */
  arabic(value: number | string): string {
    return toArabicDigits(value);
  }

  /** Reads the schedule the background job publishes. */
  loadWarningSchedule() {
    this.http
      .get<any>(`${environment.apiBaseUrl}/api/attendance/warnings/schedule`)
      .subscribe({
        next: (res: any) => this.warningSchedule.set(res?.data ?? res ?? null),
        error: () => this.warningSchedule.set(null),
      });
  }

  /** Runs the same pass the Friday job runs, now, so the schedule can be proved without waiting. */
  runWarningsNow() {
    if (this.scheduleRunning()) return;

    this.scheduleRunning.set(true);
    this.scheduleResult.set(null);

    this.http
      .post<{ data: { ran: boolean; sent: number; alreadyWarned: number; reason: string } }>(
        `${environment.apiBaseUrl}/api/attendance/warnings/run-now`,
        {},
      )
      .subscribe({
        next: (res) => {
          this.scheduleRunning.set(false);
          const d: any = res?.data ?? res;
          this.scheduleResult.set(
            d && typeof d.sent === 'number' ? `${d.sent}|${d.alreadyWarned}` : null,
          );
          this.loadWarningSchedule();
        },
        error: () => {
          this.scheduleRunning.set(false);
          this.scheduleResult.set('error');
        },
      });
  }
}
