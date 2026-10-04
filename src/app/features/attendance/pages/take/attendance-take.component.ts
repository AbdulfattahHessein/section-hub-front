import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { ViewSwitchComponent } from '../../../../shared/view-switch/view-switch.component';
import { AuthStore } from '../../../../core/auth/auth.store';
import { HasPermissionDirective } from '../../../../core/auth/has-permission.directive';
import { AppPermissions } from '../../../../core/auth/permissions';
import {
  LookupService,
  PersonOption as LookupPerson,
} from '../../../../core/lookup/lookup.service';
import { extractApiErrorMessage } from '../../../../core/api/api-error';
import { DynamicValidatorMessage } from '../../../../shared/dynamic-error/core/dynamic-validator-message.directive';
import { Session } from '../../../sections/models/section.models';
import { SessionsService } from '../../../sections/services/sessions.service';
import { AttendanceRow, AttendanceStatus } from '../../models/attendance.models';
import { AttendanceService } from '../../services/attendance.service';

@Component({
  selector: 'app-attendance-take',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, TranslatePipe, DynamicValidatorMessage, HasPermissionDirective, ViewSwitchComponent],
  templateUrl: './attendance-take.component.html',
  styleUrl: './attendance-take.component.css',
})
export class AttendanceTakeComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly api = inject(AttendanceService);
  private readonly sessionsApi = inject(SessionsService);
  private readonly lookup = inject(LookupService);
  private readonly translate = inject(TranslateService);
  readonly auth = inject(AuthStore);
  readonly view = signal<'auto' | 'table' | 'cards'>('auto');
  readonly P = AppPermissions;

  readonly AttendanceStatus = AttendanceStatus;
  readonly statuses = [
    AttendanceStatus.Present,
    AttendanceStatus.Absent,
    AttendanceStatus.Late,
    AttendanceStatus.Excused,
  ];

  readonly sessionId = signal('');
  readonly session = signal<Session | null>(null);
  readonly rows = signal<AttendanceRow[]>([]);
  readonly students = signal<LookupPerson[]>([]);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly savingId = signal<string | null>(null);
  readonly markingAll = signal(false);
  readonly excuseTargetId = signal<string | null>(null);
  readonly showGuestModal = signal(false);
  readonly guestSaving = signal(false);
  readonly guestError = signal<string | null>(null);

  readonly excuseForm = new FormGroup({
    reason: new FormControl<string>('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(500)],
    }),
  });

  readonly guestForm = new FormGroup({
    studentId: new FormControl<string>('', { nonNullable: true, validators: [Validators.required] }),
  });

  constructor() {
    const id = this.route.snapshot.paramMap.get('sessionId') ?? '';
    this.sessionId.set(id);
    this.sessionsApi.get(id).subscribe({ next: (s) => this.session.set(s) });
    this.lookup.people({ canEnroll: true }).subscribe({ next: (s) => this.students.set(s) });
    this.load();
  }

  statusKey(s: AttendanceStatus): string {
    switch (s) {
      case AttendanceStatus.Present: return 'attendance.present';
      case AttendanceStatus.Absent: return 'attendance.absent';
      case AttendanceStatus.Late: return 'attendance.late';
      case AttendanceStatus.Excused: return 'attendance.excused';
    }
  }

  get presentCount(): number {
    return this.rows().filter((r) => r.status === AttendanceStatus.Present).length;
  }

  load(): void {
    const id = this.sessionId();
    if (!id) return;
    this.loading.set(true);
    this.error.set(null);
    this.api.getSession(id).subscribe({
      next: (rows) => {
        this.rows.set(rows);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(this.msg(err));
        this.loading.set(false);
      },
    });
  }

  setStatus(row: AttendanceRow, status: AttendanceStatus): void {
    if (status === AttendanceStatus.Excused) {
      this.excuseTargetId.set(row.studentId);
      this.excuseForm.reset({
        reason: row.excusedReason ?? '',
      });
      return;
    }
    this.excuseTargetId.set(null);
    this.save(row.studentId, status, null);
  }

  submitExcuse(row: AttendanceRow): void {
    if (this.excuseForm.invalid) {
      this.excuseForm.markAllAsTouched();
      return;
    }
    const reason = this.excuseForm.getRawValue().reason.trim();
    this.excuseTargetId.set(null);
    this.save(row.studentId, AttendanceStatus.Excused, reason);
  }

  save(studentId: string, status: AttendanceStatus, reason: string | null): void {
    this.savingId.set(studentId);
    this.api.mark(this.sessionId(), studentId, status, reason).subscribe({
      next: () => {
        this.rows.update((rows) =>
          rows.map((r) =>
            r.studentId === studentId
              ? { ...r, status, excusedReason: reason }
              : r,
          ),
        );
        this.savingId.set(null);
      },
      error: (err) => {
        this.error.set(this.msg(err));
        this.savingId.set(null);
      },
    });
  }

  markAll(): void {
    this.markingAll.set(true);
    this.api.markAllPresent(this.sessionId()).subscribe({
      next: () => {
        this.markingAll.set(false);
        this.load();
      },
      error: (err) => {
        this.error.set(this.msg(err));
        this.markingAll.set(false);
      },
    });
  }

  openGuest(): void {
    this.guestForm.reset({ studentId: '' });
    this.guestError.set(null);
    this.showGuestModal.set(true);
  }

  submitGuest(): void {
    if (this.guestForm.invalid || this.guestSaving()) {
      this.guestForm.markAllAsTouched();
      return;
    }
    this.guestSaving.set(true);
    this.guestError.set(null);
    const studentId = this.guestForm.getRawValue().studentId;
    this.api.mark(this.sessionId(), studentId, AttendanceStatus.Present, null).subscribe({
      next: () => {
        this.guestSaving.set(false);
        this.showGuestModal.set(false);
        this.load();
      },
      error: (err) => {
        this.guestError.set(this.msg(err));
        this.guestSaving.set(false);
      },
    });
  }

  private msg(err: unknown): string {
    const m = extractApiErrorMessage(err);
    return m.startsWith('common.') ? this.translate.instant(m) : m;
  }
}


