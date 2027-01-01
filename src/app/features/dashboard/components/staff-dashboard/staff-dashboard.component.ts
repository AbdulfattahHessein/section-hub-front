import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import {
  Accordion,
  AccordionContent,
  AccordionHeader,
  AccordionPanel,
} from '@openng/optimus-ui/accordion';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { Skeleton } from '@openng/optimus-ui/skeleton';
import { Tag } from '@openng/optimus-ui/tag';
import { AppPermissions } from '../../../../core/auth/permissions';
import { HasPermissionDirective } from '../../../../core/auth/has-permission.directive';
import { SessionStatusPipe } from '../../../../shared/pipes/session-status.pipe';
import { ShortTimePipe } from '../../../../shared/pipes/short-time.pipe';
import { WeekdayPipe } from '../../../../shared/pipes/weekday.pipe';
import { LocalizedDatePipe } from '../../../../shared/pipes/localized-date.pipe';
import { isoOfDay, tomorrowOf } from '../../../../shared/utils/agenda-date';
import { AR_SESSIONS, AR_STUDENTS, arabicCount } from '../../../../shared/utils/arabic-count';
import type { TagSeverity } from '../../../../shared/utils/attendance-status';
import { sessionStatusSeverity } from '../../../../shared/utils/session-status';
import {
  SessionState,
  sessionState,
  sessionStateKey,
  sessionStateSeverity,
} from '../../../../shared/utils/session-state';
import { WeekDetailComponent } from '../week-detail/week-detail.component';
import { SessionStatus } from '../../../../shared/models/sections.enums';
import { SessionsService } from '../../../sections/services/sessions.service';
import { FlaggedStudent } from '../../../attendance/models/attendance.models';
import { AttendanceService } from '../../../attendance/services/attendance.service';
import { DashboardService, StaffInsights, TaAgendaRow } from '../../services/dashboard.service';
import { LoadingPanelComponent } from '../../../../shared/loading/loading-panel.component';
import { LtrDirective } from '../../../../shared/ltr/ltr.directive';

@Component({
  selector: 'app-staff-dashboard',

  imports: [LtrDirective, LoadingPanelComponent, 
    RouterLink,
    TranslatePipe,
    HasPermissionDirective,
    Accordion,
    AccordionPanel,
    AccordionHeader,
    AccordionContent,
    ButtonDirective,
    SelectButton,
    Skeleton,
    Tag,
    WeekDetailComponent,
    SessionStatusPipe,
    WeekdayPipe,
    LocalizedDatePipe,
    ShortTimePipe,
    FormsModule,
  ],
  templateUrl: './staff-dashboard.component.html',
})
export class StaffDashboardComponent {
  private readonly api = inject(DashboardService);
  private readonly attendanceApi = inject(AttendanceService);

  /**
   * The names behind the at-risk counter. The count alone tells a TA something is wrong;
   * the list tells them who to talk to.
   */
  readonly flagged = signal<FlaggedStudent[]>([]);
  readonly flaggedLoaded = signal(false);
  private readonly stubsApi = inject(SessionsService);
  private readonly router = inject(Router);
  readonly P = AppPermissions;
  readonly SessionStatus = SessionStatus;

  /** Daily-work cards — null until the endpoint responds. */
  readonly insights = signal<StaffInsights | null>(null);

  private readonly today = new Date();
  readonly todayDay: number = this.today.getDay();
  readonly days = [0, 1, 2, 3, 4, 5, 6];

  /** The day after today, loaded up front: "what is tomorrow" is the first question. */
  readonly tomorrow = tomorrowOf(this.today);
  readonly tomorrowAgenda = signal<TaAgendaRow[]>([]);

  /** Selected day chip (0..6) — defaults to today. */
  readonly day = signal(this.todayDay);
  readonly agendaDate = signal<string>(this.isoOf(this.todayDay));
  readonly agenda = signal<TaAgendaRow[]>([]);
  readonly agendaLoading = signal(false);
  readonly savingKey = signal<string | null>(null);

  /** Currently open row (accordion) — loads once and stays open. */
  readonly expandedKey = signal<string | null>(null);

  /** The accordion reports the open panel; keep the lazy detail in sync. */
  onExpandedChange(value: string | number | string[] | number[] | null | undefined) {
    this.expandedKey.set(typeof value === 'string' ? value : null);
  }

  /** Today's agenda kept permanently — basis for the current/next cards. */
  readonly todayAgenda = signal<TaAgendaRow[]>([]);

  /** The slot running right now (from today's agenda). */
  readonly currentRow = computed(() => {
    const now = this.nowMinutes();
    return this.todayAgenda().find(
      (r) =>
        this.hasActiveSession(r) &&
        this.minutes(r.startTime) <= now &&
        now < this.minutes(r.endTime),
    );
  });

  /** First upcoming slot after now. */
  readonly nextRow = computed(() => {
    const now = this.nowMinutes();
    return this.todayAgenda()
      .filter((r) => this.hasActiveSession(r) && this.minutes(r.startTime) > now)
      .at(0);
  });

  /** True when the given agenda slot is currently running (today only). */
  isCurrentRow(row: TaAgendaRow): boolean {
    return (
      this.hasActiveSession(row) &&
      this.day() === this.todayDay &&
      this.currentRow()?.sectionId === row.sectionId &&
      this.currentRow()?.startTime === row.startTime
    );
  }

  constructor() {
    this.api.staff().subscribe({
      next: (i) => this.insights.set(i),
      error: () => this.insights.set(null),
    });
    this.attendanceApi.flaggedStudents().subscribe({
      next: (res) => {
        this.flagged.set(res.students);
        this.flaggedLoaded.set(true);
      },
      error: () => this.flaggedLoaded.set(true),
    });
    this.reloadAgendas();

    this.api.agenda(this.tomorrow.iso).subscribe({
      // Past the term end the slot exists and the term does not: the row would advertise a
      // class that will not run, so it does not appear here at all.
      next: (rows) => this.tomorrowAgenda.set(rows.filter((row) => !row.outsideTerm)),
    });
  }

  // ================= Daily-work cards =================


  /** Absences card tone: any absence = red, none = green. */
  /** "طالب واحد" / "طالبين" / "٣ طلاب" — a count that agrees with its own number. */
  readonly flaggedText = computed(() => {
    const count = this.flagged().length;
    const people = arabicCount(count, AR_STUDENTS);
    return count <= 1 ? `${people} قرب من حد الغياب` : `${people} قربوا من حد الغياب`;
  });

  readonly unmarkedText = computed(
    () => `${arabicCount(this.unmarkedToday().length, AR_SESSIONS)} لسه من غير تحضير`,
  );

  /** This account teaches nothing in the selected term — a different empty page from a quiet day. */
  readonly noSections = computed(() => this.insights()?.sectionsCount === 0);

  /** Nothing today at all: no slots, nothing running, nothing left to start. */
  readonly quietDay = computed(
    () => !this.todaySessions().length && !this.currentRow() && !this.nextRow(),
  );

  readonly lastAbsentTone = computed(() =>
    (this.insights()?.lastSession?.absentCount ?? 0) > 0
      ? 'var(--tone-error-text)'
      : 'var(--tone-success-text)',
  );

  /** Tone of the at-risk students card. */
  readonly riskTone = computed(() =>
    (this.insights()?.riskStudentsCount ?? 0) > 0
      ? 'var(--tone-error-text)'
      : 'var(--tone-success-text)',
  );

  /** Last-session description inside the hint: course code + section number. */
  readonly lastSessionLabel = computed(() => {
    const s = this.insights()?.lastSession;
    return s ? `${s.courseCode} — ${s.sectionNumber}` : '';
  });

  // ================= Day agenda =================

  /** Gregorian date of the selected day within the coming week (forward: today = today). */
  private isoOf(day: number): string {
    return isoOfDay(day, this.today);
  }

  selectDay(day: number) {
    if (this.day() === day) return;
    this.day.set(day);
    this.agendaDate.set(this.isoOf(day));
    // Each day starts collapsed: the key is day-agnostic (section + start time),
    // so a leftover key could silently re-open a matching row on the new day.
    this.expandedKey.set(null);
    this.loadAgenda();
  }

  protected loadAgenda() {
    this.agendaLoading.set(true);
    this.api.agenda(this.agendaDate()).subscribe({
      next: (rows) => {
        this.agenda.set(rows);
        this.agendaLoading.set(false);
        if (this.day() === this.todayDay) this.todayAgenda.set(rows);
      },
      error: () => {
        this.agendaLoading.set(false);
      },
    });
  }

  /** Load the selected agenda + today's agenda. */
  private reloadAgendas() {
    this.loadAgenda();
    if (this.day() !== this.todayDay) {
      this.api.agenda(this.isoOf(this.todayDay)).subscribe({
        next: (rows) => this.todayAgenda.set(rows),
      });
    }
  }

  // ================= Session and attendance actions =================

  rowKey(row: TaAgendaRow): string {
    return `${row.sectionId}|${row.startTime}`;
  }

  /** Active session = exists and not cancelled. */
  hasActiveSession(row: TaAgendaRow): boolean {
    return !!row.session && row.session.status !== SessionStatus.Cancelled;
  }

  /** The meeting was called off — the row stays so the reason is visible. */
  isCancelled(row: TaAgendaRow): boolean {
    return row.session?.status === SessionStatus.Cancelled;
  }

  /** Row tint: cancelled = red, running now = green, otherwise neutral. */
  rowState(row: TaAgendaRow): 'cancelled' | 'current' | 'normal' {
    if (this.isCancelled(row)) return 'cancelled';
    if (this.isCurrentRow(row)) return 'current';
    return 'normal';
  }

  protected readonly SessionState = SessionState;
  /** The sessions past their date that nobody approved yet — work, not a number to admire. */
  protected readonly pendingApprovalCount = computed(
    () => this.insights()?.pendingAttendanceCount ?? 0,
  );
  /** "٣ جلسات" / "جلستين" / "جلسة واحدة" — the count through the app's own Arabic helper. */
  protected readonly pendingApprovalText = computed(() => {
    const count = this.pendingApprovalCount();
    return count === 0 ? '' : arabicCount(count, AR_SESSIONS);
  });
  /** The pending sessions the card names, not just the oldest one. */
  protected readonly pendingApprovalSessions = computed(
    () => this.insights()?.pendingAttendanceSessions ?? [],
  );
  protected readonly pendingApprovalSessionId = computed(
    () => this.insights()?.pendingAttendanceSessionId ?? null,
  );
  protected readonly pendingApprovalDate = computed(
    () => this.insights()?.pendingAttendanceSessionDate ?? null,
  );
  protected readonly pendingApprovalLabel = computed(() => {
    const insight = this.insights();
    if (!insight?.pendingAttendanceSessionLabel) return '';
    return insight.pendingAttendanceSessionLabel;
  });
  protected readonly state = sessionState;
  protected readonly stateKey = sessionStateKey;
  protected readonly stateSeverity = sessionStateSeverity;

  protected sessionSeverity(status: number): TagSeverity {
    return sessionStatusSeverity(status);
  }

  /**
   * The day's teaching in one list, so a TA opening at 10:00 sees what to open next instead of
   * a number. A slot without a created session says so; a created one gets the button.
   */
  readonly todaySessions = computed(() =>
    this.todayAgenda().filter(
      // A date outside the term has slots in the timetable but no session to mark, so it is
      // not part of the day's to-do list — it is called out as خارج الترم instead.
      (row) => !row.outsideTerm && row.session?.status !== SessionStatus.Cancelled,
    ),
  );

  /** True when today's date sits outside the term, so the timetable has slots but the term does not. */
  readonly todayOutsideTerm = computed(
    () => this.todayAgenda().length > 0 && this.todayAgenda().every((row) => row.outsideTerm),
  );

  /** Slots today that still have no attendance taken — the TA's actual to-do. */
  readonly unmarkedToday = computed(() =>
    this.todaySessions().filter((row) => !row.session || row.session.status === SessionStatus.Scheduled),
  );

  /** Open the attendance sheet for a slot, creating the session first when it is still a stub. */
  openToday(row: TaAgendaRow) {
    if (row.session?.id) {
      this.router.navigate(['/attendance', row.session.id]);
      return;
    }
    this.createSession(row);
  }

  /** One-click: create an attendance session from the fixed slot — then jump into attendance. */
  createSession(row: TaAgendaRow) {
    if (this.savingKey()) return;
    this.savingKey.set(this.rowKey(row));
    this.stubsApi
      .create({
        sectionId: row.sectionId,
        weekNumber: row.weekNumber,
        venueId: row.venueId,
        date: this.agendaDate(),
        startTime: row.startTime,
        endTime: row.endTime,
      })
      .subscribe({
        next: (sessionId) => {
          // Fastest path: go straight to attendance; agenda refreshes in the background.
          this.savingKey.set(null);
          this.router.navigate(['/attendance', sessionId]);
          this.reloadAgendas();
        },
        error: () => {
          this.savingKey.set(null);
        },
      });
  }

  // ================= Time helpers =================

  private minutes(time: string): number {
    const [h, m] = time.split(':').map(Number);
    return h * 60 + (m || 0);
  }

  private nowMinutes(): number {
    const n = new Date();
    return n.getHours() * 60 + n.getMinutes();
  }

}
