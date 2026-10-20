import { Component, computed, inject, signal } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { AttendanceBadgeClassPipe } from '../../../../shared/pipes/attendance-badge-class.pipe';
import { AttendanceStatusPipe } from '../../../../shared/pipes/attendance-status.pipe';
import { SessionStatusBadgeClassPipe } from '../../../../shared/pipes/session-status-class.pipe';
import { SessionStatusPipe } from '../../../../shared/pipes/session-status.pipe';
import { ShortTimePipe } from '../../../../shared/pipes/short-time.pipe';
import { WeekdayPipe } from '../../../../shared/pipes/weekday.pipe';
import { StatCardComponent, StatTone } from '../../../../shared/stat-card/stat-card.component';
import { WeekDetailComponent } from '../week-detail/week-detail.component';
import { SessionStatus } from '../../../../shared/models/sections.enums';
import { DashboardService, StudentDashboard, TaAgendaRow } from '../../services/dashboard.service';

@Component({
  selector: 'app-student-dashboard',

  imports: [
    TranslatePipe,
    StatCardComponent,
    WeekDetailComponent,
    AttendanceStatusPipe,
    AttendanceBadgeClassPipe,
    SessionStatusPipe,
    SessionStatusBadgeClassPipe,
    WeekdayPipe,
    ShortTimePipe,
  ],
  templateUrl: './student-dashboard.component.html',
})
export class StudentDashboardComponent {
  private readonly api = inject(DashboardService);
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

  toggleRow(key: string) {
    this.expandedKey.set(this.expandedKey() === key ? null : key);
  }

  // ================= Attendance cards =================

  readonly attendance = computed(() => this.data()?.attendance);

  /** Attendance-rate tone: below 75% turns red. */
  readonly rateTone = computed<StatTone>(() => {
    const rate = this.attendance()?.rate ?? 0;
    return rate >= 75 ? 'success' : rate === 0 ? 'neutral' : 'error';
  });

  /** Absences card tone. */
  readonly absentTone = computed<StatTone>(() =>
    (this.attendance()?.absent ?? 0) > 0 ? 'error' : 'success',
  );

  constructor() {
    this.api.student().subscribe({
      next: (d) => this.data.set(d),
      error: () => this.data.set(null),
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

  /** The slot running now — badge next to the row in today's agenda. */
  isCurrent(row: TaAgendaRow): boolean {
    if (this.day() !== this.todayDay || this.isCancelled(row)) return false;
    const now = this.nowMinutes();
    return this.minutes(row.startTime) <= now && now < this.minutes(row.endTime);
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
