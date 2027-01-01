import { HttpClient } from '@angular/common/http';
import { AR_COURSES, AR_SESSIONS, AR_STUDENTS, arabicCount } from '../../../../shared/utils/arabic-count';
import { Component, computed, effect, inject, signal } from '@angular/core';
import { catchError, of } from 'rxjs';
import { environment } from '../../../../../environments/environment';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { RouterLink } from '@angular/router';
import { HasPermissionDirective } from '../../../../core/auth/has-permission.directive';
import { AppPermissions } from '../../../../core/auth/permissions';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { Skeleton } from '@openng/optimus-ui/skeleton';
import { LocalizedDatePipe } from '../../../../shared/pipes/localized-date.pipe';
import { toDigits } from '../../../../shared/utils/arabic-count';
import { TermOverviewService } from '../../services/term-overview.service';
import { LtrDirective } from '../../../../shared/ltr/ltr.directive';

interface QuickLink {
  route: string;
  titleKey: string;
  descKey: string;
  permission: string;
  icon: string;
}

/**
 * A session whose sheet is still open: what the approval card lists. The fields are the session
 * list's own, so the card needs no second read model.
 */
export interface PendingApprovalSession {
  id: string;
  courseCode: string;
  courseTitle: string;
  sectionNumber: string;
  effectiveTA_Name: string;
  date: string;
}

export interface WarningsOutcome {
  studentsOverLine: number;
  coursesOverLine: number;
  studentsSent: number;
  studentsAlreadyWarned: number;
}

@Component({
  selector: 'app-admin-dashboard',

  imports: [LtrDirective, 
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
  private readonly translate = inject(TranslateService);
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
  /**
   * What the last pass the button ran actually did, in people: who is over a line, over how many
   * course-sections, and whether any of them heard about it for the first time now. The API's
   * message counts stay out of the card — "0 sent, 12 stood" was a sentence nobody could read.
   */
  readonly warningsOutcome = signal<WarningsOutcome | null>(null);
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
  readonly scheduleOutcome = signal<WarningsOutcome | null>(null);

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

    // The sessions behind the number, so the card names them instead of leaving the reader to
    // guess which ones they are. Same rule, same endpoint as the sessions list.
    effect(() => {
      const term = this.overview.term();
      if (!term) return;
      this.http
        .get<{ data: PendingApprovalSession[] }>(`${environment.apiBaseUrl}/api/sessions`, {
          params: { pendingApproval: true, termId: term.id },
        })
        .pipe(catchError(() => of(null)))
        .subscribe((r) => this.pendingSessions.set(r?.data ?? []));
    });
  }

  /** The waiting sessions themselves, oldest first, as the sessions list returns them. */
  readonly pendingSessions = signal<PendingApprovalSession[]>([]);
  /** Whether the card is showing the whole queue or the first few. */
  readonly showAllPending = signal(false);

  readonly pendingCount = computed(() => {
    const rows = this.pendingSessions();
    return rows.length > 0 ? rows.length : (this.overview.pendingApproval() ?? 0);
  });
  readonly visiblePending = computed(() => {
    const rows = this.pendingSessions();
    return this.showAllPending() ? rows : rows.slice(0, 5);
  });
  readonly hasMorePending = computed(() => this.pendingSessions().length > 5);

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
  readonly pendingApprovalText = computed(() => arabicCount(this.pendingCount(), AR_SESSIONS));

  /** Whether the term's last day has passed, for the "term ended" caption. */
  readonly termEnded = computed(() => {
    const term = this.overview.term();
    return term ? Date.now() > new Date(term.endDate).getTime() : false;
  });

  /** Send the absence warnings the current numbers justify; the endpoint is idempotent. */
  recomputeWarnings() {
    if (this.recomputingWarnings()) return;

    this.recomputingWarnings.set(true);
    this.warningsOutcome.set(null);
    this.warningsFailed.set(false);

    this.http
      .post<{ data: Partial<WarningsOutcome> & { warningsSent?: number } }>(
        `${environment.apiBaseUrl}/api/attendance/warnings/recompute`,
        {},
      )
      .subscribe({
        next: (res) => {
          this.recomputingWarnings.set(false);
          const d: any = res?.data ?? res;
          if (!d) return;
          this.warningsOutcome.set({
            studentsOverLine: d.studentsOverLine ?? 0,
            coursesOverLine: d.coursesOverLine ?? 0,
            studentsSent: d.studentsSent ?? 0,
            studentsAlreadyWarned: d.studentsAlreadyWarned ?? 0,
          });
        },
        error: () => {
          this.recomputingWarnings.set(false);
          this.warningsFailed.set(true);
        },
      });
  }

  /**
   * The result as one sentence a TA can act on: nothing sent says so first, then who is over the
   * line and over how many course-sections. Counts are written as words with their number, so
   * "2" never arrives naked beside a "12".
   */
  readonly warningsSentence = computed(() => this.sentence(this.warningsOutcome()));
  readonly scheduleSentence = computed(() => this.sentence(this.scheduleOutcome()));

  private sentence(o: WarningsOutcome | null): string | null {
    if (!o) return null;

    const students = this.people(o.studentsOverLine);
    const courses = this.courses(o.coursesOverLine);

    if (o.studentsOverLine === 0)
      return this.translate.instant('dashboard.admin.warnings.outcomeNone');

    if (o.studentsSent === 0)
      return this.translate.instant('dashboard.admin.warnings.outcomeNothingNew', {
        students,
        courses,
      });

    if (o.studentsAlreadyWarned === 0)
      return this.translate.instant('dashboard.admin.warnings.outcomeSentAll', {
        sent: this.people(o.studentsSent),
        courses,
      });

    return this.translate.instant('dashboard.admin.warnings.outcomeSentSome', {
      sent: this.people(o.studentsSent),
      already: this.people(o.studentsAlreadyWarned),
      courses,
    });
  }

  /** "طالبين" / "2 students" — the noun agrees with the number in the language on screen. */
  private people(n: number): string {
    return (this.translate.currentLang() || 'ar') === 'ar' ? arabicCount(n, AR_STUDENTS) : this.english(n, 'student');
  }

  private courses(n: number): string {
    return (this.translate.currentLang() || 'ar') === 'ar' ? arabicCount(n, AR_COURSES) : this.english(n, 'course');
  }

  private english(n: number, noun: string): string {
    return `${toDigits(n)} ${noun}${n === 1 ? '' : 's'}`;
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
    this.scheduleOutcome.set(null);

    this.http
      .post<{ data: { ran: boolean; reason: string } & Partial<WarningsOutcome> }>(
        `${environment.apiBaseUrl}/api/attendance/warnings/run-now`,
        {},
      )
      .subscribe({
        next: (res) => {
          this.scheduleRunning.set(false);
          const d: any = res?.data ?? res;
          if (!d) {
            this.scheduleResult.set('error');
            return;
          }
          if (d.ran === false) {
            // Not due, or no term running: the pass did not run, and saying "0 sent" would be a lie.
            this.scheduleResult.set('skipped');
          } else {
            this.scheduleOutcome.set({
              studentsOverLine: d.studentsOverLine ?? 0,
              coursesOverLine: d.coursesOverLine ?? 0,
              studentsSent: d.studentsSent ?? 0,
              studentsAlreadyWarned: d.studentsAlreadyWarned ?? 0,
            });
          }
          this.loadWarningSchedule();
        },
        error: () => {
          this.scheduleRunning.set(false);
          this.scheduleResult.set('error');
        },
      });
  }
}
