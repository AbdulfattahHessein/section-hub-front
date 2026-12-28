import { HttpClient } from '@angular/common/http';
import { AR_SESSIONS, arabicCount } from '../../../../shared/utils/arabic-count';
import { Component, computed, inject, signal } from '@angular/core';
import { environment } from '../../../../../environments/environment';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { RouterLink } from '@angular/router';
import { HasPermissionDirective } from '../../../../core/auth/has-permission.directive';
import { AppPermissions } from '../../../../core/auth/permissions';
import { TranslatePipe } from '@ngx-translate/core';
import { Skeleton } from '@openng/optimus-ui/skeleton';
import { LocalizedDatePipe } from '../../../../shared/pipes/localized-date.pipe';
import { toDigits } from '../../../../shared/utils/arabic-count';
import { TermOverviewService } from '../../services/term-overview.service';

interface QuickLink {
  route: string;
  titleKey: string;
  descKey: string;
  permission: string;
  icon: string;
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
  private readonly http = inject(HttpClient);
  /** The term's numbers, each landing on its own so a slow endpoint cannot blank the page. */
  readonly overview = inject(TermOverviewService);
  readonly P = AppPermissions;

  /**
   * A card still waiting after this short grace says it is loading, so a cold start reads as
   * "working on it" instead of an empty box.
   */
  readonly gracePassed = signal(false);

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
    setTimeout(() => this.gracePassed.set(true), 700);
  }

  /** The tiles' counts in the site's digits; null while that one value is still in flight. */
  readonly sectionsText = computed(() => {
    const v = this.overview.sections();
    return v === null ? null : toDigits(v);
  });
  readonly sessionsThisWeekText = computed(() => {
    const v = this.overview.sessionsThisWeek();
    return v === null ? null : toDigits(v);
  });
  readonly flaggedText = computed(() => {
    const v = this.overview.flaggedStudents();
    return v === null ? null : toDigits(v);
  });
  readonly weeksText = computed(() => {
    const v = this.overview.teachingWeeks();
    return v === null ? null : toDigits(v);
  });
  readonly pendingApprovalText = computed(() => {
    const v = this.overview.pendingApproval();
    return v === null ? null : arabicCount(v, AR_SESSIONS);
  });

  /** Whether the term's last day has passed, for the "term ended" caption. */
  readonly termEnded = computed(() => {
    const term = this.overview.term();
    return term ? Date.now() > new Date(term.endDate).getTime() : false;
  });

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
    return toDigits(value);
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
