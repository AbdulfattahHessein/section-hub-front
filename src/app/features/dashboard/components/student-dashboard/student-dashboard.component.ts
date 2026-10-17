import { Component, computed, inject, signal } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { AttendanceBadgeClassPipe } from '../../../../shared/pipes/attendance-badge-class.pipe';
import { AttendanceStatusPipe } from '../../../../shared/pipes/attendance-status.pipe';
import { ShortTimePipe } from '../../../../shared/pipes/short-time.pipe';
import { WeekdayPipe } from '../../../../shared/pipes/weekday.pipe';
import { StatCardComponent, StatTone } from '../../../../shared/stat-card/stat-card.component';
import { WeekDetailComponent } from '../week-detail/week-detail.component';
import { SessionStatus } from '../../../sections/models/section.models';
import { DashboardService, StudentDashboard, TaAgendaRow } from '../../services/dashboard.service';

@Component({
  selector: 'app-student-dashboard',

  imports: [
    TranslatePipe,
    StatCardComponent,
    WeekDetailComponent,
    AttendanceStatusPipe,
    AttendanceBadgeClassPipe,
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

  /** اليوم المختار في الشبار (0..6) — افتراضياً النهاردة. */
  readonly day = signal(this.todayDay);
  readonly agendaDate = signal<string>(this.isoOf(this.todayDay));
  readonly agenda = signal<TaAgendaRow[]>([]);
  readonly agendaLoading = signal(false);

  /** الصف المفتوح حالياً (accordion). */
  readonly expandedKey = signal<string | null>(null);

  toggleRow(key: string) {
    this.expandedKey.set(this.expandedKey() === key ? null : key);
  }

  // ================= كاردات الحضور =================

  readonly attendance = computed(() => this.data()?.attendance);

  /** لون نسبة الحضور: تحت حد 75% يبقى أحمر. */
  readonly rateTone = computed<StatTone>(() => {
    const rate = this.attendance()?.rate ?? 0;
    return rate >= 75 ? 'success' : rate === 0 ? 'neutral' : 'error';
  });

  /** لون كارت الغياب. */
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

  // ================= أجندة الأيام =================

  rowKey(row: TaAgendaRow): string {
    return `${row.sectionId}|${row.startTime}`;
  }

  /** تاريخ ميلادي لليوم المختار ضمن الأسبوع الجاي (تطلعي: النهاردة = النهاردة). */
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

  /** جلسة فعالة = موجودة ومش ملغاة. */
  hasActiveSession(row: TaAgendaRow): boolean {
    return !!row.session && row.session.status !== SessionStatus.Cancelled;
  }

  /** السكن اللي وقته جاي دلوقتي — شارة جوار الصف في أجندة النهاردة. */
  isCurrent(row: TaAgendaRow): boolean {
    if (this.day() !== this.todayDay) return false;
    const now = this.nowMinutes();
    return this.minutes(row.startTime) <= now && now < this.minutes(row.endTime);
  }

  // ================= مساعدات الوقت =================

  private minutes(time: string): number {
    const [h, m] = time.split(':').map(Number);
    return h * 60 + (m || 0);
  }

  private nowMinutes(): number {
    const n = new Date();
    return n.getHours() * 60 + n.getMinutes();
  }
}
