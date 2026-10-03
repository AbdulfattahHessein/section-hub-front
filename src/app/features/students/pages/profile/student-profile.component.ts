import { Component, computed, effect, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { ViewSwitchComponent } from '../../../../shared/view-switch/view-switch.component';
import { extractApiErrorMessage } from '../../../../core/api/api-error';
import { AcademicContextService } from '../../../../core/academic/academic-context.service';
import { LocalizedDatePipe } from '../../../../shared/pipes/localized-date.pipe';
import { SessionStatus } from '../../../sections/models/section.models';
import { StudentProfile } from '../../models/student-profile.models';
import { StudentProfileService } from '../../services/student-profile.service';

export enum AttendanceStatus {
  Present = 1,
  Absent = 2,
  Late = 3,
  Excused = 4,
}

const weekdayKeys = [
  'days.sunday',
  'days.monday',
  'days.tuesday',
  'days.wednesday',
  'days.thursday',
  'days.friday',
  'days.saturday',
];

@Component({
  selector: 'app-student-profile',
  standalone: true,
  imports: [TranslatePipe, LocalizedDatePipe, ViewSwitchComponent],
  templateUrl: './student-profile.component.html',
  styleUrl: './student-profile.component.css',
})
export class StudentProfileComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly api = inject(StudentProfileService);
  private readonly academic = inject(AcademicContextService);
  private readonly translate = inject(TranslateService);
  readonly view = signal<'auto' | 'table' | 'cards'>('auto');

  readonly profile = signal<StudentProfile | null>(null);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  private lastKey = '';

  readonly scheduleDays = computed(() => {
    const groups = new Map<string, NonNullable<StudentProfile>['schedule']>();
    for (const s of this.profile()?.schedule ?? []) {
      const list = groups.get(s.date);
      if (list) list.push(s);
      else groups.set(s.date, [s]);
    }
    return [...groups.entries()];
  });

  constructor() {
    this.route.paramMap.subscribe((p) => {
      const id = p.get('studentId');
      if (id) this.load(id);
      else {
        this.profile.set(null);
        this.error.set(null);
      }
    });
    effect(() => {
      this.academic.termId();
      const id = this.route.snapshot.paramMap.get('studentId');
      if (id) this.load(id);
    });
  }

  load(id: string): void {
    const term = this.academic.termId() || '';
    const key = `${id}|${term}`;
    if (key === this.lastKey) return;
    this.lastKey = key;
    this.loading.set(true);
    this.error.set(null);
    this.api.get(id, this.academic.termId() || undefined).subscribe({
      next: (p) => {
        this.profile.set(p);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(this.msg(err));
        this.loading.set(false);
      },
    });
  }

  dayKey(date: string): string {
    return weekdayKeys[new Date(date + 'T00:00').getDay()];
  }

  attendanceKey(s: number): string {
    switch (s) {
      case AttendanceStatus.Present: return 'attendance.present';
      case AttendanceStatus.Absent: return 'attendance.absent';
      case AttendanceStatus.Late: return 'attendance.late';
      case AttendanceStatus.Excused: return 'attendance.excused';
      default: return 'attendance.absent';
    }
  }

  attendanceBadge(s: number): string {
    switch (s) {
      case AttendanceStatus.Present: return 'badge-green';
      case AttendanceStatus.Absent: return 'badge-red';
      case AttendanceStatus.Late: return 'badge-amber';
      case AttendanceStatus.Excused: return 'badge-indigo';
      default: return 'badge-slate';
    }
  }

  sessionKey(s: number): string {
    switch (s) {
      case SessionStatus.Scheduled: return 'sections.scheduled';
      case SessionStatus.Rescheduled: return 'sections.rescheduled';
      case SessionStatus.Cancelled: return 'sections.cancelled';
      case SessionStatus.CancelledDueToHoliday: return 'sections.holiday';
      case SessionStatus.Makeup: return 'sections.makeup';
      case SessionStatus.Completed: return 'sections.completed';
      default: return 'sections.scheduled';
    }
  }

  sessionBadge(s: number): string {
    switch (s) {
      case SessionStatus.Scheduled: return 'badge-indigo';
      case SessionStatus.Rescheduled: return 'badge-amber';
      case SessionStatus.Cancelled:
      case SessionStatus.CancelledDueToHoliday: return 'badge-red';
      case SessionStatus.Makeup: return 'badge-amber';
      case SessionStatus.Completed: return 'badge-green';
      default: return 'badge-slate';
    }
  }

  shortTime(t: string): string {
    return t.slice(0, 5);
  }

  private msg(err: unknown): string {
    const m = extractApiErrorMessage(err);
    return m.startsWith('common.') ? this.translate.instant(m) : m;
  }
}



