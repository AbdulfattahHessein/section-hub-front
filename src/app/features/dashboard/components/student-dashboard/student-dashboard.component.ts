import { Component, computed, inject, signal } from '@angular/core';
import { forkJoin } from 'rxjs';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { TranslatePipe } from '@ngx-translate/core';
import {
  Accordion,
  AccordionContent,
  AccordionHeader,
  AccordionPanel,
} from '@openng/optimus-ui/accordion';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { Message } from '@openng/optimus-ui/message';
import { Skeleton } from '@openng/optimus-ui/skeleton';
import { Tag } from '@openng/optimus-ui/tag';
import { AttendanceStatusPipe } from '../../../../shared/pipes/attendance-status.pipe';
import { SessionStatusPipe } from '../../../../shared/pipes/session-status.pipe';
import { ShortTimePipe } from '../../../../shared/pipes/short-time.pipe';
import { WeekdayPipe } from '../../../../shared/pipes/weekday.pipe';
import { LocalizedDatePipe } from '../../../../shared/pipes/localized-date.pipe';
import { AttendanceStatus } from '../../../../shared/models/attendance.enums';
import { SessionStatus } from '../../../../shared/models/sections.enums';
import {
  attendanceStatusSeverity,
  type TagSeverity,
} from '../../../../shared/utils/attendance-status';
import { sessionStatusSeverity } from '../../../../shared/utils/session-status';
import { sessionStateKey, sessionStateSeverity } from '../../../../shared/utils/session-state';
import {
  AR_DAYS,
  AR_HOURS,
  AR_MINUTES,
  AR_SESSIONS,
  arabicCount,
} from '../../../../shared/utils/arabic-count';
import { dateOnly } from '../../../../shared/utils/stamp';
import { WeekDetailComponent } from '../week-detail/week-detail.component';
import {
  AbsenceWatch,
  SectionAbsence,
} from '../../../attendance/models/attendance.models';
import { AttendanceService } from '../../../attendance/services/attendance.service';
import { AcademicContextService } from '../../../../core/academic/academic-context.service';
import { DashboardService, StudentDashboard, TaAgendaRow } from '../../services/dashboard.service';

/** An agenda row with the day it was fetched for — the week view lists several days at once. */
type AgendaRowView = TaAgendaRow & { date: string };

@Component({
  selector: 'app-student-dashboard',

  imports: [
    RouterLink,
    TranslatePipe,
    Accordion,
    AccordionPanel,
    AccordionHeader,
    AccordionContent,
    SelectButton,
    Message,
    Skeleton,
    Tag,
    WeekDetailComponent,
    AttendanceStatusPipe,
    SessionStatusPipe,
    WeekdayPipe,
    LocalizedDatePipe,
    ShortTimePipe,
    FormsModule,
  ],
  templateUrl: './student-dashboard.component.html',
})
export class StudentDashboardComponent {
  private readonly api = inject(DashboardService);
  private readonly academic = inject(AcademicContextService);
  private readonly attendanceApi = inject(AttendanceService);

  /**
   * Absence per section. The dashboard warns where the absence actually is: a section the
   * student is fine in never inherits another course's banner.
   */
  readonly watch = signal<AbsenceWatch | null>(null);
  readonly flagged = computed<SectionAbsence[]>(
    () => (this.watch()?.sections ?? []).filter((s) => s.level !== 'none'),
  );
  readonly SessionStatus = SessionStatus;

  readonly data = signal<StudentDashboard | null>(null);

  private readonly today = new Date();
  readonly todayDay: number = this.today.getDay();
  readonly days = [0, 1, 2, 3, 4, 5, 6];

  /** Two ways to read the week: today only, or the whole week in one list. */
  readonly mode = signal<'today' | 'week'>('today');
  readonly modes: ('today' | 'week')[] = ['today', 'week'];

  /** The next session the student will actually sit in, found forward from today. */
  readonly nextSession = signal<AgendaRowView | null>(null);

  /** Selected day chip (0..6) — defaults to today. */
  readonly day = signal(this.todayDay);
  readonly agendaDate = signal<string>(this.isoOf(this.todayDay));
  readonly agenda = signal<AgendaRowView[]>([]);
  readonly agendaLoading = signal(false);

  /** Currently open row (accordion). */
  readonly expandedKey = signal<string | null>(null);

  /** The accordion reports the open panel; keep the lazy detail in sync. */
  onExpandedChange(value: string | number | string[] | number[] | null | undefined) {
    this.expandedKey.set(typeof value === 'string' ? value : null);
  }

  // ================= Attendance cards =================

  readonly attendance = computed(() => this.data()?.attendance);

  /** Attendance-rate tone: below 75% turns red. */
  readonly rateTone = computed(() => {
    const rate = this.attendance()?.rate ?? 0;
    if (rate >= 75) return 'var(--tone-success-text)';
    return rate === 0 ? 'var(--p-text-color)' : 'var(--tone-error-text)';
  });

  /** Absences card tone. */
  readonly absentTone = computed(() =>
    (this.attendance()?.absent ?? 0) > 0 ? 'var(--tone-error-text)' : 'var(--tone-success-text)',
  );

  constructor() {
    this.api.student().subscribe({
      next: (d) => this.data.set(d),
      error: () => this.data.set(null),
    });
    this.attendanceApi.absenceWatch().subscribe({
      next: (w) => this.watch.set(w),
      error: () => this.watch.set(null),
    });
    this.loadAgenda();
    this.findNextSession();
  }

  setMode(mode: 'today' | 'week') {
    if (this.mode() === mode) return;
    this.mode.set(mode);
    this.expandedKey.set(null);
    if (mode === 'today') {
      this.agendaDate.set(this.isoOf(this.day()));
      this.loadAgenda();
      return;
    }
    this.loadWeek();
  }

  /** Every day of the coming week in one list, so the student does not tap through chips. */
  private loadWeek() {
    this.agendaLoading.set(true);
    const dates = this.days.map((d) => this.isoOf(d));
    forkJoin(dates.map((date) => this.api.studentAgenda(date))).subscribe({
      next: (days) => {
        const rows = days
          .flatMap((dayRows, index) => dayRows.map((row) => ({ ...row, date: dates[index] })))
          .sort((a, b) => `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`));
        this.agenda.set(rows);
        this.agendaLoading.set(false);
      },
      error: () => {
        this.agendaLoading.set(false);
      },
    });
  }

  /**
   * Walks forward from today to the first session that has not finished yet. One request per
   * day, stopping at the first hit, so a student with a session today pays for one call.
   */
  private findNextSession(offset = 0) {
    if (offset > 6) return;
    const date = this.isoOf((this.todayDay + offset) % 7);
    // Past the term end there is no next session to promise: the slot may exist, the term does not.
    const termEnd = this.academic.currentTerm()?.endDate;
    if (termEnd && date > termEnd) {
      this.nextSession.set(null);
      return;
    }
    this.api.studentAgenda(date).subscribe({
      next: (rows) => {
        const upcoming = rows
          .map((row) => ({ ...row, date }))
          .filter((row) => {
          if (row.session?.status === SessionStatus.Cancelled) return false;
            if (offset > 0) return true;
            return this.minutes(row.endTime) > this.nowMinutes();
          });

        if (upcoming.length > 0) {
          this.nextSession.set(upcoming[0]);
          return;
        }
        this.findNextSession(offset + 1);
      },
      error: () => this.findNextSession(offset + 1),
    });
  }

  /**
   * "بعد ٤٩ دقيقة" / "بعد ٣ ساعات" / "بعد ٣ أيام" — read at a glance, not a timestamp, and in
   * the language of the page: the card is Arabic, so the count is too.
   */
  readonly nextIn = computed(() => {
    const row = this.nextSession();
    if (!row) return '';
    const start = new Date(`${row.date}T${row.startTime}`);
    const minutes = Math.round((start.getTime() - Date.now()) / 60000);
    if (minutes <= 0) return 'now';
    if (minutes < 60) return arabicCount(minutes, AR_MINUTES);
    const hours = Math.round(minutes / 60);
    if (hours < 24) return arabicCount(hours, AR_HOURS);
    return arabicCount(Math.round(hours / 24), AR_DAYS);
  });

  /** "جلستين" / "٣ جلسات" — the held-session count written the way Arabic says it. */
  readonly markedText = computed(() => arabicCount(this.attendance()?.marked ?? 0, AR_SESSIONS));

  /** The grades strip: the newest few items the student already has a score for. */
  readonly grades = computed(() => this.data()?.latestGrades ?? []);

  /** Today as yyyy-MM-dd in the reader's own calendar, for the term comparisons below. */
  private todayIso(): string {
    const d = new Date();
    return `${d.getFullYear()}-${`${d.getMonth() + 1}`.padStart(2, '0')}-${`${d.getDate()}`.padStart(2, '0')}`;
  }

  /**
   * True once the term's last day is behind us. An empty week then has a reason, and a reason is
   * worth more than "nothing this week": the student wants to know when teaching starts again.
   */
  readonly termEnded = computed(() => {
    const end = this.academic.currentTerm()?.endDate;
    if (!end) return false;
    return this.todayIso() > end.slice(0, 10);
  });

  /** The next term on the calendar, when the year has one after today. */
  readonly nextTerm = computed(() => {
    const today = this.todayIso();
    return (
      this.academic
        .yearTerms()
        .filter((t) => !!t.startDate && t.startDate.slice(0, 10) > today)
        .sort((a, b) => a.startDate.localeCompare(b.startDate))[0] ?? null
    );
  });

  readonly termEndLabel = computed(() => dateOnly(this.academic.currentTerm()?.endDate));
  readonly nextTermLabel = computed(() => dateOnly(this.nextTerm()?.startDate));

  /** True only when the absence is actually over a threshold — no bare percentage. */
  readonly showAbsenceWarning = computed(
    () => (this.data()?.attendance.absenceLevel ?? 'none') !== 'none',
  );

  // ================= Day agenda =================

  rowKey(row: TaAgendaRow): string {
    return `${row.sectionId}|${row.startTime}`;
  }

  /** Gregorian date of the selected day within the coming week (forward: today = today). */
  private isoOf(day: number): string {
    const now = new Date();
    const delta = (day - now.getDay() + 7) % 7;
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + delta);
    return `${d.getFullYear()}-${`${d.getMonth() + 1}`.padStart(2, '0')}-${`${d.getDate()}`.padStart(2, '0')}`;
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

  private loadAgenda() {
    this.agendaLoading.set(true);
    this.api.studentAgenda(this.agendaDate()).subscribe({
      next: (rows) => {
        this.agenda.set(rows.map((row) => ({ ...row, date: this.agendaDate() })));
        this.agendaLoading.set(false);
      },
      error: () => {
        this.agendaLoading.set(false);
      },
    });
  }

  /** Active session = exists and not cancelled. */
  hasActiveSession(row: TaAgendaRow): boolean {
    return !!row.session && row.session.status !== SessionStatus.Cancelled;
  }

  /** The meeting was called off — the row stays so the student can read why. */
  isCancelled(row: TaAgendaRow): boolean {
    return row.session?.status === SessionStatus.Cancelled;
  }

  /** Whether the row has a status chip at all (empty cluster = dead gutter). */
  hasRowStatus(row: TaAgendaRow): boolean {
    return this.isCancelled(row) || row.attendanceStatus !== null || this.hasActiveSession(row);
  }

  /** The slot running now — badge next to the row in today's agenda. */
  isCurrent(row: TaAgendaRow): boolean {
    if (this.day() !== this.todayDay || this.isCancelled(row)) return false;
    const now = this.nowMinutes();
    return this.minutes(row.startTime) <= now && now < this.minutes(row.endTime);
  }

  /** Row tint: cancelled = red, running now = green, otherwise neutral. */
  rowState(row: TaAgendaRow): 'cancelled' | 'current' | 'normal' {
    if (this.isCancelled(row)) return 'cancelled';
    if (this.isCurrent(row)) return 'current';
    return 'normal';
  }

  protected readonly stateKey = sessionStateKey;
  protected readonly stateSeverity = sessionStateSeverity;

  protected sessionSeverity(status: number): TagSeverity {
    return sessionStatusSeverity(status);
  }

  protected attendanceSeverity(status: AttendanceStatus): TagSeverity {
    return attendanceStatusSeverity(status);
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
