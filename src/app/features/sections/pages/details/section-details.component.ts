import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { ViewSwitchComponent } from '../../../../shared/view-switch/view-switch.component';
import { HasPermissionDirective } from '../../../../core/auth/has-permission.directive';
import { AppPermissions } from '../../../../core/auth/permissions';
import { extractApiErrorMessage } from '../../../../core/api/api-error';
import {
  LookupService,
  PersonOption as LookupPerson,
  VenueOption,
} from '../../../../core/lookup/lookup.service';
import { RosterEntry, Section, Session, Slot } from '../../models/section.models';
import { EnrollmentsService } from '../../services/enrollments.service';
import { SectionsService } from '../../services/sections.service';
import { SessionsService } from '../../services/sessions.service';
import { SlotsService } from '../../services/slots.service';
import { SlotTableComponent } from '../../components/slot-table/slot-table.component';
import { SlotCardsComponent } from '../../components/slot-cards/slot-cards.component';
import {
  SlotFormModalComponent,
  SlotFormValue,
} from '../../components/slot-form-modal/slot-form-modal.component';
import { RosterTableComponent } from '../../components/roster-table/roster-table.component';
import { RosterCardsComponent } from '../../components/roster-cards/roster-cards.component';
import { EnrollModalComponent } from '../../components/enroll-modal/enroll-modal.component';
import { SessionTableComponent } from '../../components/session-table/session-table.component';
import { SessionCardsComponent } from '../../components/session-cards/session-cards.component';
import {
  SessionFormModalComponent,
  SessionFormValue,
} from '../../components/session-form-modal/session-form-modal.component';
import {
  MakeupModalComponent,
  MakeupFormValue,
} from '../../components/makeup-modal/makeup-modal.component';
import {
  UpdateSessionModalComponent,
  UpdateSessionFormValue,
} from '../../components/update-session-modal/update-session-modal.component';
import {
  SubstituteModalComponent,
  SubstituteFormValue,
} from '../../components/substitute-modal/substitute-modal.component';

type ModalKind =
  | null
  | 'slot'
  | 'enroll'
  | 'session'
  | 'makeup'
  | 'update'
  | 'substitute';

@Component({
  selector: 'app-section-details',
  standalone: true,
  imports: [
    RouterLink,
    TranslatePipe,
    HasPermissionDirective,
    ViewSwitchComponent,
    SlotTableComponent,
    SlotCardsComponent,
    SlotFormModalComponent,
    RosterTableComponent,
    RosterCardsComponent,
    EnrollModalComponent,
    SessionTableComponent,
    SessionCardsComponent,
    SessionFormModalComponent,
    MakeupModalComponent,
    UpdateSessionModalComponent,
    SubstituteModalComponent,
  ],
  templateUrl: './section-details.component.html',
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
  readonly sessionsError = signal<string | null>(null);

  constructor() {
    const id = this.route.snapshot.paramMap.get('id') ?? '';
    this.sectionId.set(id);
    this.lookup.venues().subscribe({ next: (v) => this.venues.set(v) });
    this.lookup.people({ canTeach: true }).subscribe({ next: (t) => this.tas.set(t) });
    this.lookup.people({ canEnroll: true }).subscribe({ next: (s) => this.students.set(s) });
    this.loadAll();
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
    this.formError.set(null);
    this.modal.set('slot');
  }

  openSlotEdit(row: Slot): void {
    this.editingSlot.set(row);
    this.formError.set(null);
    this.modal.set('slot');
  }

  submitSlot(value: SlotFormValue): void {
    if (this.saving()) return;
    this.saving.set(true);
    this.formError.set(null);
    const req = this.editingSlot()
      ? this.slotsApi.update(this.editingSlot()!.id, value)
      : this.slotsApi.create({ ...value, sectionId: this.sectionId() });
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
    this.error.set(null);
    this.slotsApi.delete(row.id).subscribe({
      next: () => this.loadSlots(),
      error: (err) => this.error.set(this.msg(err)),
    });
  }

  deleteSession(row: Session): void {
    this.sessionsError.set(null);
    this.sessionsApi.delete(row.id).subscribe({
      next: () => this.loadSessions(),
      error: (err) => this.sessionsError.set(this.msg(err)),
    });
  }

  // ---------- roster ----------
  openEnroll(): void {
    this.formError.set(null);
    this.modal.set('enroll');
  }

  submitEnroll(studentId: string): void {
    if (this.saving()) return;
    this.saving.set(true);
    this.formError.set(null);
    this.enrollApi.enroll(this.sectionId(), [studentId]).subscribe({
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
    this.enrollApi.unenroll(this.sectionId(), row.studentId).subscribe({
      next: () => this.loadRoster(),
      error: (err) => this.error.set(this.msg(err)),
    });
  }

  // ---------- sessions ----------
  openSessionCreate(): void {
    this.formError.set(null);
    this.modal.set('session');
  }

  submitSession(value: SessionFormValue): void {
    if (this.saving()) return;
    this.saving.set(true);
    this.formError.set(null);
    this.sessionsApi
      .create({ sectionId: this.sectionId(), ...value })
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
    this.formError.set(null);
    this.modal.set('makeup');
  }

  submitMakeup(value: MakeupFormValue): void {
    if (this.saving()) return;
    this.saving.set(true);
    this.formError.set(null);
    this.sessionsApi
      .makeup({ sectionId: this.sectionId(), ...value })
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
    this.formError.set(null);
    this.modal.set('update');
  }

  submitUpdate(value: UpdateSessionFormValue): void {
    const target = this.targetSession();
    if (!target || this.saving()) return;
    this.saving.set(true);
    this.formError.set(null);
    this.sessionsApi
      .update(target.id, { ...value, changeReason: value.changeReason.trim() || null })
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
    this.formError.set(null);
    this.modal.set('substitute');
  }

  submitSubstitute(value: SubstituteFormValue): void {
    const target = this.targetSession();
    if (!target || this.saving()) return;
    this.saving.set(true);
    this.formError.set(null);
    this.sessionsApi.substitute(target.id, value.taId, value.changeReason.trim()).subscribe({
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
