import { Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { AppPermissions } from '../../../../core/auth/permissions';
import { HasPermissionDirective } from '../../../../core/auth/has-permission.directive';
import { SessionStatusBadgeClassPipe } from '../../../../shared/pipes/session-status-class.pipe';
import { SessionStatusPipe } from '../../../../shared/pipes/session-status.pipe';
import { ShortTimePipe } from '../../../../shared/pipes/short-time.pipe';
import { WeekdayPipe } from '../../../../shared/pipes/weekday.pipe';
import { WeekDetailComponent } from '../week-detail/week-detail.component';
import { StatCardComponent, StatTone } from '../../../../shared/stat-card/stat-card.component';
import { SessionStatus } from '../../../sections/models/section.models';
import { SessionsService } from '../../../sections/services/sessions.service';
import {
  DashboardService,
  StaffInsights,
  TaAgendaRow,
} from '../../services/dashboard.service';

@Component({
  selector: 'app-staff-dashboard',

  imports: [
    RouterLink,
    TranslatePipe,
    HasPermissionDirective,
    StatCardComponent,
    WeekDetailComponent,
    SessionStatusPipe,
    SessionStatusBadgeClassPipe,
    WeekdayPipe,
    ShortTimePipe,
  ],
  templateUrl: './staff-dashboard.component.html',
})
export class StaffDashboardComponent {
  private readonly api = inject(DashboardService);
  private readonly stubsApi = inject(SessionsService);
  private readonly router = inject(Router);
  readonly P = AppPermissions;
  readonly SessionStatus = SessionStatus;

  /** كاردات الشغل اليومي — بتحتمل null لحد ما الـ endpoint يرجع. */
  readonly insights = signal<StaffInsights | null>(null);

  private readonly today = new Date();
  readonly todayDay: number = this.today.getDay();
  readonly days = [0, 1, 2, 3, 4, 5, 6];

  /** اليوم المختار في الشبار (0..6) — افتراضياً النهاردة. */
  readonly day = signal(this.todayDay);
  readonly agendaDate = signal<string>(this.isoOf(this.todayDay));
  readonly agenda = signal<TaAgendaRow[]>([]);
  readonly agendaLoading = signal(false);
  readonly savingKey = signal<string | null>(null);

  /** الصف المفتوح حالياً (accordion) — مفsurvey مرة واحدة وبيفض مكشف. */
  readonly expandedKey = signal<string | null>(null);

  toggleRow(key: string) {
    this.expandedKey.set(this.expandedKey() === key ? null : key);
  }

  /** أجندة النهاردة بشكل دائم — أساس كروت "الحالي/الجاي". */
  readonly todayAgenda = signal<TaAgendaRow[]>([]);

  /** السكن اللي وقته جاي دلوقتي (من أجندة النهاردة). */
  readonly currentRow = computed(() => {
    const now = this.nowMinutes();
    return this.todayAgenda().find(
      (r) => this.minutes(r.startTime) <= now && now < this.minutes(r.endTime),
    );
  });

  /** أول سكن جاي بعد دلوقتي. */
  readonly nextRow = computed(() => {
    const now = this.nowMinutes();
    return this.todayAgenda()
      .filter((r) => this.minutes(r.startTime) > now)
      .at(0);
  });

  constructor() {
    this.api.staff().subscribe({
      next: (i) => this.insights.set(i),
      error: () => this.insights.set(null),
    });
    this.reloadAgendas();
  }

  // ================= كاردات الشغل اليومي =================

  /** امشي على أول جلسة بانتظار التحضير مباشرة (لو فيه واحدة). */
  openPending() {
    const id = this.insights()?.pendingAttendanceSessionId;
    if (id) this.router.navigate(['/attendance', id]);
  }

  /** لون كارت الغياب: فيه غياب = أحمر، مفيش = أخضر. */
  readonly lastAbsentTone = computed<StatTone>(() =>
    (this.insights()?.lastSession?.absentCount ?? 0) > 0 ? 'error' : 'success',
  );

  /** لون كارت الطلبة تحت الخطر. */
  readonly riskTone = computed<StatTone>(() =>
    (this.insights()?.riskStudentsCount ?? 0) > 0 ? 'error' : 'success',
  );

  /** توصيف آخر جلسة داخل الـ hint: كود المقرر + رقم السكشن + التاريخ. */
  readonly lastSessionLabel = computed(() => {
    const s = this.insights()?.lastSession;
    return s ? `${s.courseCode} — #${s.sectionNumber} • ${s.date}` : '';
  });

  // ================= أجندة الأيام =================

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

  /** تحميل الأجندة المختارة + أجندة النهاردة. */
  private reloadAgendas() {
    this.loadAgenda();
    if (this.day() !== this.todayDay) {
      this.api.agenda(this.isoOf(this.todayDay)).subscribe({
        next: (rows) => this.todayAgenda.set(rows),
      });
    }
  }

  // ================= أزرار الجلسة والحضور =================

  rowKey(row: TaAgendaRow): string {
    return `${row.sectionId}|${row.startTime}`;
  }

  /** جلسة فعالة = موجودة ومش ملغاة. */
  hasActiveSession(row: TaAgendaRow): boolean {
    return !!row.session && row.session.status !== SessionStatus.Cancelled;
  }

  /** One-click: إنشاء جلسة حضور بمواعيد/قاعة الميعاد الثابت — وبعدها دخول مباشر على الحضور. */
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
          // أسرع وصول: ندخل على الحضور على طول، والأجندة تتحدث في الخلفية.
          this.savingKey.set(null);
          this.router.navigate(['/attendance', sessionId]);
          this.reloadAgendas();
        },
        error: () => {
          this.savingKey.set(null);
        },
      });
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
