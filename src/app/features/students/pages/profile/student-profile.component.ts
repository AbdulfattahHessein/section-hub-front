import { Component, computed, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { extractApiErrorMessage } from '../../../../core/api/api-error';
import { LookupService, PersonOption } from '../../../../core/lookup/lookup.service';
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
  imports: [ReactiveFormsModule, TranslatePipe, LocalizedDatePipe],
  templateUrl: './student-profile.component.html',
  styleUrl: './student-profile.component.css',
})
export class StudentProfileComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly api = inject(StudentProfileService);
  private readonly lookup = inject(LookupService);
  private readonly translate = inject(TranslateService);

  readonly profile = signal<StudentProfile | null>(null);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

  readonly search = new FormControl<string>('', { nonNullable: true });
  readonly matches = signal<PersonOption[]>([]);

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
  }

  load(id: string): void {
    this.loading.set(true);
    this.error.set(null);
    this.api.get(id).subscribe({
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

  onSearch(): void {
    const term = this.search.value.trim();
    if (term.length < 2) {
      this.matches.set([]);
      return;
    }
    this.lookup.people('Student', term).subscribe({
      next: (r) => this.matches.set(r.slice(0, 8)),
      error: () => this.matches.set([]),
    });
  }

  openMatch(id: string): void {
    this.matches.set([]);
    this.search.setValue('');
    this.router.navigate(['/students', id, 'profile']);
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
