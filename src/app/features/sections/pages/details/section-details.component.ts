import { LocalizedDatePipe } from '../../../../shared/pipes/localized-date.pipe';
import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { ViewSwitchComponent } from '../../../../shared/view-switch/view-switch.component';
import { HasPermissionDirective } from '../../../../core/auth/has-permission.directive';
import { AppPermissions } from '../../../../core/auth/permissions';
import { extractApiErrorMessage } from '../../../../core/api/api-error';
import { DynamicValidatorMessage } from '../../../../shared/dynamic-error/core/dynamic-validator-message.directive';
import {
  LookupService,
  PersonOption as LookupPerson,
  VenueOption,
} from '../../../../core/lookup/lookup.service';
import {
  RosterEntry,
  Section,
  Session,
  SessionStatus,
  Slot,
  WeekDays,
} from '../../models/section.models';
import { EnrollmentsService } from '../../services/enrollments.service';
import { SectionsService } from '../../services/sections.service';
import { SessionsService } from '../../services/sessions.service';
import { SlotsService } from '../../services/slots.service';

type ModalKind = null | 'slot' | 'enroll' | 'session' | 'makeup' | 'update' | 'substitute';

@Component({
  selector: 'app-section-details',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, TranslatePipe, LocalizedDatePipe, DynamicValidatorMessage, HasPermissionDirective, ViewSwitchComponent],
  templateUrl: './section-details.component.html',
  styleUrl: './section-details.component.css',
})
export class SectionDetailsComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly api = inject(SectionsService);
  private readonly slotsApi = inject(SlotsService);
  private readonly sessionsApi = inject(SessionsService);
  private readonly enrollApi = inject(EnrollmentsService);
  private readonly lookup = inject(LookupService);
  private readonly translate = inject(TranslateService);
  readonly view = signal<'auto' | 'table' | 'cards'>('auto');
  readonly P = AppPermissions;

  readonly SessionStatus = SessionStatus;
  readonly weekDays = WeekDays;
  readonly statuses = [
    SessionStatus.Scheduled,
    SessionStatus.Rescheduled,
    SessionStatus.Cancelled,
    SessionStatus.Makeup,
    SessionStatus.Completed,
  ];

  readonly sectionId = signal('');
  readonly section = signal<Section | null>(null);
  readonly slots = signal<Slot[]>([]);
  readonly roster = signal<RosterEntry[]>([]);
  readonly sessions = signal<Session[]>([]);
  readonly venues = signal<VenueOption[]>([]);
  readonly tas = signal<LookupPerson[]>([]);
  readonly students = signal<LookupPerson[]>([]);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

  readonly modal = signal<ModalKind>(null);
  readonly editingSlot = signal<Slot | null>(null);
  readonly targetSession = signal<Session | null>(null);
  readonly saving = signal(false);
  readonly formError = signal<string | null>(null);
  readonly pendingUnenrollId = signal<string | null>(null);
  readonly pendingDeleteSlotId = signal<string | null>(null);
  readonly pendingDeleteSessionId = signal<string | null>(null);
  readonly sessionsError = signal<string | null>(null);

  readonly slotForm = new FormGroup({
    venueId: new FormControl<string>('', { nonNullable: true, validators: [Validators.required] }),
    dayOfWeek: new FormControl<number>(6, { nonNullable: true, validators: [Validators.required] }),
    startTime: new FormControl<string>('10:00', { nonNullable: true, validators: [Validators.required] }),
    endTime: new FormControl<string>('12:00', { nonNullable: true, validators: [Validators.required] }),
  });

  readonly enrollForm = new FormGroup({
    studentId: new FormControl<string>('', { nonNullable: true, validators: [Validators.required] }),
  });

  readonly sessionForm = new FormGroup({
    weekNumber: new FormControl<number>(1, {
      nonNullable: true,
      validators: [Validators.required, Validators.min(1)],
    }),
    date: new FormControl<string>('', { nonNullable: true, validators: [Validators.required] }),
    venueId: new FormControl<string>('', { nonNullable: true }),
    startTime: new FormControl<string>('', { nonNullable: true }),
    endTime: new FormControl<string>('', { nonNullable: true }),
    effectiveTA_Id: new FormControl<string>('', { nonNullable: true }),
  });

  readonly makeupForm = new FormGroup({
    weekNumber: new FormControl<number>(1, {
      nonNullable: true,
      validators: [Validators.required, Validators.min(1)],
    }),
    venueId: new FormControl<string>('', { nonNullable: true, validators: [Validators.required] }),
    date: new FormControl<string>('', { nonNullable: true, validators: [Validators.required] }),
    startTime: new FormControl<string>('10:00', { nonNullable: true, validators: [Validators.required] }),
    endTime: new FormControl<string>('12:00', { nonNullable: true, validators: [Validators.required] }),
    effectiveTA_Id: new FormControl<string>('', { nonNullable: true }),
    changeReason: new FormControl<string>('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(500)],
    }),
  });

  readonly updateForm = new FormGroup({
    venueId: new FormControl<string>('', { nonNullable: true, validators: [Validators.required] }),
    date: new FormControl<string>('', { nonNullable: true, validators: [Validators.required] }),
    startTime: new FormControl<string>('10:00', { nonNullable: true, validators: [Validators.required] }),
    endTime: new FormControl<string>('12:00', { nonNullable: true, validators: [Validators.required] }),
    status: new FormControl<SessionStatus>(SessionStatus.Rescheduled, { nonNullable: true }),
    changeReason: new FormControl<string>('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(500)],
    }),
  });

  readonly substituteForm = new FormGroup({
    taId: new FormControl<string>('', { nonNullable: true, validators: [Validators.required] }),
    changeReason: new FormControl<string>('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(500)],
    }),
  });

  constructor() {
    const id = this.route.snapshot.paramMap.get('id') ?? '';
    this.sectionId.set(id);
    // Backend requires a reason for any status except Scheduled.
    this.updateForm.controls.status.valueChanges.subscribe((s) => {
      const reason = this.updateForm.controls.changeReason;
      if (s === SessionStatus.Scheduled) {
        reason.setValidators([Validators.maxLength(500)]);
      } else {
        reason.setValidators([Validators.required, Validators.maxLength(500)]);
      }
      reason.updateValueAndValidity();
    });
    this.lookup.venues().subscribe({ next: (v) => this.venues.set(v) });
    this.lookup.people({ canTeach: true }).subscribe({ next: (t) => this.tas.set(t) });
    this.lookup.people({ canEnroll: true }).subscribe({ next: (s) => this.students.set(s) });
    this.loadAll();
  }

  dayKey(d: number): string {
    return ['days.sunday', 'days.monday', 'days.tuesday', 'days.wednesday', 'days.thursday', 'days.friday', 'days.saturday'][d];
  }

  statusKey(s: SessionStatus): string {
    switch (s) {
      case SessionStatus.Scheduled: return 'sections.scheduled';
      case SessionStatus.Rescheduled: return 'sections.rescheduled';
      case SessionStatus.Cancelled: return 'sections.cancelled';
      case SessionStatus.Makeup: return 'sections.makeup';
      case SessionStatus.Completed: return 'sections.completed';
    }
  }

  statusBadge(s: SessionStatus): string {
    switch (s) {
      case SessionStatus.Scheduled: return 'badge-indigo';
      case SessionStatus.Rescheduled: return 'badge-amber';
      case SessionStatus.Cancelled: return 'badge-red';
      case SessionStatus.Makeup: return 'badge-amber';
      case SessionStatus.Completed: return 'badge-green';
    }
  }

  shortTime(t: string): string {
    return t.slice(0, 5);
  }

  loadAll(): void {
    const id = this.sectionId();
    if (!id) return;
    this.loading.set(true);
    this.error.set(null);
    this.api.get(id).subscribe({
      next: (s) => {
        this.section.set(s);
        this.loadSlots();
        this.loadRoster();
        this.loadSessions();
      },
      error: (err) => {
        this.error.set(this.msg(err));
        this.loading.set(false);
      },
    });
  }

  loadSlots(): void {
    this.slotsApi.list(this.sectionId()).subscribe({ next: (r) => this.slots.set(r) });
  }

  loadRoster(): void {
    this.enrollApi.roster(this.sectionId()).subscribe({ next: (r) => this.roster.set(r) });
  }

  loadSessions(): void {
    this.sessionsApi.list(this.sectionId()).subscribe({
      next: (r) => {
        this.sessions.set(r);
        this.sessionsError.set(null);
        this.loading.set(false);
      },
      error: (err) => {
        this.sessionsError.set(this.msg(err));
        this.loading.set(false);
      },
    });
  }

  // ---------- slots ----------
  openSlotCreate(): void {
    this.editingSlot.set(null);
    this.slotForm.reset({ venueId: '', dayOfWeek: 6, startTime: '10:00', endTime: '12:00' });
    this.formError.set(null);
    this.modal.set('slot');
  }

  openSlotEdit(row: Slot): void {
    this.editingSlot.set(row);
    this.slotForm.reset({
      venueId: row.venueId,
      dayOfWeek: row.dayOfWeek,
      startTime: row.startTime.slice(0, 5),
      endTime: row.endTime.slice(0, 5),
    });
    this.formError.set(null);
    this.modal.set('slot');
  }

  submitSlot(): void {
    if (this.slotForm.invalid || this.saving()) {
      this.slotForm.markAllAsTouched();
      return;
    }
    const v = this.slotForm.getRawValue();
    const payload = {
      venueId: v.venueId,
      dayOfWeek: Number(v.dayOfWeek),
      startTime: v.startTime,
      endTime: v.endTime,
    };
    this.saving.set(true);
    this.formError.set(null);
    const req = this.editingSlot()
      ? this.slotsApi.update(this.editingSlot()!.id, payload)
      : this.slotsApi.create({ ...payload, sectionId: this.sectionId() });
    req.subscribe({
      next: () => {
        this.saving.set(false);
        this.modal.set(null);
        this.loadSlots();
      },
      error: (err) => {
        this.formError.set(this.msg(err));
        this.saving.set(false);
      },
    });
  }

  deleteSlot(row: Slot): void {
    if (this.pendingDeleteSlotId() !== row.id) {
      this.pendingDeleteSlotId.set(row.id);
      return;
    }
    this.pendingDeleteSlotId.set(null);
    this.error.set(null);
    this.slotsApi.delete(row.id).subscribe({
      next: () => this.loadSlots(),
      error: (err) => this.error.set(this.msg(err)),
    });
  }

  deleteSession(row: Session): void {
    if (this.pendingDeleteSessionId() !== row.id) {
      this.pendingDeleteSessionId.set(row.id);
      return;
    }
    this.pendingDeleteSessionId.set(null);
    this.sessionsError.set(null);
    this.sessionsApi.delete(row.id).subscribe({
      next: () => this.loadSessions(),
      error: (err) => this.sessionsError.set(this.msg(err)),
    });
  }

  // ---------- roster ----------
  openEnroll(): void {
    this.enrollForm.reset({ studentId: '' });
    this.formError.set(null);
    this.modal.set('enroll');
  }

  submitEnroll(): void {
    if (this.enrollForm.invalid || this.saving()) {
      this.enrollForm.markAllAsTouched();
      return;
    }
    this.saving.set(true);
    this.formError.set(null);
    this.enrollApi.enroll(this.sectionId(), [this.enrollForm.getRawValue().studentId]).subscribe({
      next: () => {
        this.saving.set(false);
        this.modal.set(null);
        this.loadRoster();
      },
      error: (err) => {
        this.formError.set(this.msg(err));
        this.saving.set(false);
      },
    });
  }

  unenroll(row: RosterEntry): void {
    if (this.pendingUnenrollId() !== row.studentId) {
      this.pendingUnenrollId.set(row.studentId);
      return;
    }
    this.pendingUnenrollId.set(null);
    this.enrollApi.unenroll(this.sectionId(), row.studentId).subscribe({
      next: () => this.loadRoster(),
      error: (err) => this.error.set(this.msg(err)),
    });
  }

  // ---------- sessions ----------
  openSessionCreate(): void {
    this.sessionForm.reset({ weekNumber: 1, date: '', venueId: '', startTime: '', endTime: '', effectiveTA_Id: '' });
    this.formError.set(null);
    this.modal.set('session');
  }

  submitSession(): void {
    if (this.sessionForm.invalid || this.saving()) {
      this.sessionForm.markAllAsTouched();
      return;
    }
    const v = this.sessionForm.getRawValue();
    this.saving.set(true);
    this.formError.set(null);
    this.sessionsApi
      .create({
        sectionId: this.sectionId(),
        weekNumber: Number(v.weekNumber),
        venueId: v.venueId || null,
        date: v.date,
        startTime: v.startTime || null,
        endTime: v.endTime || null,
        effectiveTA_Id: v.effectiveTA_Id || null,
      })
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.modal.set(null);
          this.loadSessions();
        },
        error: (err) => {
          this.formError.set(this.msg(err));
          this.saving.set(false);
        },
      });
  }

  openMakeup(): void {
    this.makeupForm.reset({
      weekNumber: 1,
      venueId: '',
      date: '',
      startTime: '10:00',
      endTime: '12:00',
      effectiveTA_Id: '',
      changeReason: '',
    });
    this.formError.set(null);
    this.modal.set('makeup');
  }

  submitMakeup(): void {
    if (this.makeupForm.invalid || this.saving()) {
      this.makeupForm.markAllAsTouched();
      return;
    }
    const v = this.makeupForm.getRawValue();
    this.saving.set(true);
    this.formError.set(null);
    this.sessionsApi
      .makeup({
        sectionId: this.sectionId(),
        weekNumber: Number(v.weekNumber),
        venueId: v.venueId,
        date: v.date,
        startTime: v.startTime,
        endTime: v.endTime,
        effectiveTA_Id: v.effectiveTA_Id || null,
        changeReason: v.changeReason.trim(),
      })
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.modal.set(null);
          this.loadSessions();
        },
        error: (err) => {
          this.formError.set(this.msg(err));
          this.saving.set(false);
        },
      });
  }

  openUpdate(row: Session): void {
    this.targetSession.set(row);
    this.updateForm.reset({
      venueId: row.venueId,
      date: row.date,
      startTime: row.startTime.slice(0, 5),
      endTime: row.endTime.slice(0, 5),
      status: row.status === SessionStatus.Scheduled ? SessionStatus.Rescheduled : row.status,
      changeReason: row.changeReason ?? '',
    });
    this.formError.set(null);
    this.modal.set('update');
  }

  submitUpdate(): void {
    const target = this.targetSession();
    if (!target || this.updateForm.invalid || this.saving()) {
      this.updateForm.markAllAsTouched();
      return;
    }
    const v = this.updateForm.getRawValue();
    this.saving.set(true);
    this.formError.set(null);
    this.sessionsApi
      .update(target.id, {
        venueId: v.venueId,
        date: v.date,
        startTime: v.startTime,
        endTime: v.endTime,
        status: v.status,
        changeReason: v.changeReason.trim() || null,
      })
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.modal.set(null);
          this.loadSessions();
        },
        error: (err) => {
          this.formError.set(this.msg(err));
          this.saving.set(false);
        },
      });
  }

  openSubstitute(row: Session): void {
    this.targetSession.set(row);
    this.substituteForm.reset({ taId: '', changeReason: '' });
    this.formError.set(null);
    this.modal.set('substitute');
  }

  submitSubstitute(): void {
    const target = this.targetSession();
    if (!target || this.substituteForm.invalid || this.saving()) {
      this.substituteForm.markAllAsTouched();
      return;
    }
    const v = this.substituteForm.getRawValue();
    this.saving.set(true);
    this.formError.set(null);
    this.sessionsApi.substitute(target.id, v.taId, v.changeReason.trim()).subscribe({
      next: () => {
        this.saving.set(false);
        this.modal.set(null);
        this.loadSessions();
      },
      error: (err) => {
        this.formError.set(this.msg(err));
        this.saving.set(false);
      },
    });
  }

  closeModal(): void {
    this.modal.set(null);
  }

  private msg(err: unknown): string {
    const m = extractApiErrorMessage(err);
    return m.startsWith('common.') ? this.translate.instant(m) : m;
  }
}



