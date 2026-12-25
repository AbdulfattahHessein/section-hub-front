import { Component, computed, inject, signal } from '@angular/core';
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
import { AttendanceStatus } from '../../../../shared/models/attendance.enums';
import { SessionStatus } from '../../../../shared/models/sections.enums';
import {
  attendanceStatusSeverity,
  type TagSeverity,
} from '../../../../shared/utils/attendance-status';
import { sessionStatusSeverity } from '../../../../shared/utils/session-status';
import { WeekDetailComponent } from '../week-detail/week-detail.component';
import {
  AbsenceWatch,
  SectionAbsence,
} from '../../../attendance/models/attendance.models';
import { AttendanceService } from '../../../attendance/services/attendance.service';
import { DashboardService, StudentDashboard, TaAgendaRow } from '../../services/dashboard.service';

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
    ShortTimePipe,
    FormsModule,
  ],
  templateUrl: './student-dashboard.component.html',
})
export class StudentDashboardComponent {
  private readonly api = inject(DashboardService);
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

  /** Selected day chip (0..6) — defaults to today. */
  readonly day = signal(this.todayDay);
  readonly agendaDate = signal<string>(this.isoOf(this.todayDay));
  readonly agenda = signal<TaAgendaRow[]>([]);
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
  }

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
        this.agenda.set(rows);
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
