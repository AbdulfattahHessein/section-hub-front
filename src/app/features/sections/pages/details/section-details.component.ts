import { Component, HostListener, inject, signal } from '@angular/core';
import type { Observable } from 'rxjs';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { HasPermissionDirective } from '../../../../core/auth/has-permission.directive';
import { AppPermissions } from '../../../../core/auth/permissions';
import {
  PersonOption as LookupPerson,
  LookupService,
  VenueOption,
} from '../../../../core/lookup/lookup.service';
import { UserType } from '../../../../core/auth/user-type';
import { ViewSwitchComponent } from '../../../../shared/view-switch/view-switch.component';
import { DisableWhenArchivedDirective } from '../../../../shared/disable-when-archived/disable-when-archived.directive';
import { EnrollModalComponent } from '../../components/enroll-modal/enroll-modal.component';
import {
  MakeupFormValue,
  MakeupModalComponent,
} from '../../components/makeup-modal/makeup-modal.component';
import { RosterCardsComponent } from '../../components/roster-cards/roster-cards.component';
import { RosterTableComponent } from '../../components/roster-table/roster-table.component';
import { SessionCardsComponent } from '../../components/session-cards/session-cards.component';
import {
  SessionFormModalComponent,
  SessionFormValue,
} from '../../components/session-form-modal/session-form-modal.component';
import { SessionTableComponent } from '../../components/session-table/session-table.component';
import { SlotCardsComponent } from '../../components/slot-cards/slot-cards.component';
import {
  SlotFormModalComponent,
  SlotFormValue,
} from '../../components/slot-form-modal/slot-form-modal.component';
import { SlotTableComponent } from '../../components/slot-table/slot-table.component';
import {
  SubstituteFormValue,
  SubstituteModalComponent,
} from '../../components/substitute-modal/substitute-modal.component';
import {
  UpdateSessionFormValue,
  UpdateSessionModalComponent,
} from '../../components/update-session-modal/update-session-modal.component';
import { RosterEntry, Section, Session, Slot } from '../../models/section.models';
import { EnrollmentsService } from '../../services/enrollments.service';
import { SectionsService } from '../../services/sections.service';
import { SessionsService } from '../../services/sessions.service';
import { SlotsService } from '../../services/slots.service';

type ModalKind = null | 'slot' | 'enroll' | 'session' | 'makeup' | 'update' | 'substitute';

@Component({
  selector: 'app-section-details',

  imports: [
    RouterLink,
    TranslatePipe,
    HasPermissionDirective,
    DisableWhenArchivedDirective,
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
  readonly tab = signal<'slots' | 'roster' | 'sessions'>('slots');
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

  readonly modal = signal<ModalKind>(null);
  readonly editingSlot = signal<Slot | null>(null);
  readonly targetSession = signal<Session | null>(null);
  readonly saving = signal(false);

  readonly openMenuId = signal<string | null>(null);

  @HostListener('document:click')
  closeMenu(): void {
    this.openMenuId.set(null);
  }

  @HostListener('document:keydown.escape')
  closeMenuOnEscape(): void {
    this.openMenuId.set(null);
  }

  toggleMenu(id: string): void {
    this.openMenuId.update((v) => (v === id ? null : id));
  }

  constructor() {
    const id = this.route.snapshot.paramMap.get('id') ?? '';
    this.sectionId.set(id);
    this.lookup.venues().subscribe({ next: (v) => this.venues.set(v) });
    this.lookup
      .people({ userType: UserType.TeachingAssistant })
      .subscribe({ next: (t) => this.tas.set(t) });
    this.lookup
      .people({ userType: UserType.Student })
      .subscribe({ next: (s) => this.students.set(s) });
    this.loadAll();
  }

  loadAll(): void {
    const id = this.sectionId();
    if (!id) return;
    this.loading.set(true);
    this.api.get(id).subscribe({
      next: (s) => {
        this.section.set(s);
        this.loadSlots();
        this.loadRoster();
        this.loadSessions();
      },
      error: (err) => {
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
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
      },
    });
  }

  // ---------- slots ----------
  openSlotCreate(): void {
    this.editingSlot.set(null);
    this.modal.set('slot');
  }

  openSlotEdit(row: Slot): void {
    this.openMenuId.set(null);
    this.editingSlot.set(row);
    this.modal.set('slot');
  }

  submitSlot(value: SlotFormValue): void {
    if (this.saving()) return;
    this.saving.set(true);
    const req: Observable<unknown> = this.editingSlot()
      ? this.slotsApi.update(this.editingSlot()!.id, value)
      : this.slotsApi.create({ ...value, sectionId: this.sectionId() });
    req.subscribe({
      next: () => {
        this.saving.set(false);
        this.modal.set(null);
        this.loadSlots();
      },
      error: (err) => {
        this.saving.set(false);
      },
    });
  }

  deleteSlot(row: Slot): void {
    this.openMenuId.set(null);
    this.slotsApi.delete(row.id).subscribe({
      next: () => this.loadSlots(),
    });
  }

  deleteSession(row: Session): void {
    this.openMenuId.set(null);
    this.sessionsApi.delete(row.id).subscribe({
      next: () => this.loadSessions(),
    });
  }

  // ---------- roster ----------
  openEnroll(): void {
    this.modal.set('enroll');
  }

  submitEnroll(studentId: string): void {
    if (this.saving()) return;
    this.saving.set(true);
    this.enrollApi.enroll(this.sectionId(), [studentId]).subscribe({
      next: () => {
        this.saving.set(false);
        this.modal.set(null);
        this.loadRoster();
      },
      error: (err) => {
        this.saving.set(false);
      },
    });
  }

  unenroll(row: RosterEntry): void {
    this.enrollApi.unenroll(this.sectionId(), row.studentId).subscribe({
      next: () => this.loadRoster(),
    });
  }

  // ---------- sessions ----------
  openSessionCreate(): void {
    this.modal.set('session');
  }

  submitSession(value: SessionFormValue): void {
    if (this.saving()) return;
    this.saving.set(true);
    this.sessionsApi.create({ sectionId: this.sectionId(), ...value }).subscribe({
      next: () => {
        this.saving.set(false);
        this.modal.set(null);
        this.loadSessions();
      },
      error: (err) => {
        this.saving.set(false);
      },
    });
  }

  openMakeup(): void {
    this.modal.set('makeup');
  }

  submitMakeup(value: MakeupFormValue): void {
    if (this.saving()) return;
    this.saving.set(true);
    this.sessionsApi.makeup({ sectionId: this.sectionId(), ...value }).subscribe({
      next: () => {
        this.saving.set(false);
        this.modal.set(null);
        this.loadSessions();
      },
      error: (err) => {
        this.saving.set(false);
      },
    });
  }

  openUpdate(row: Session): void {
    this.openMenuId.set(null);
    this.targetSession.set(row);
    this.modal.set('update');
  }

  submitUpdate(value: UpdateSessionFormValue): void {
    const target = this.targetSession();
    if (!target || this.saving()) return;
    this.saving.set(true);
    this.sessionsApi
      .update(target.id, { ...value, changeReason: value.changeReason.trim() || null })
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.modal.set(null);
          this.loadSessions();
        },
        error: (err) => {
          this.saving.set(false);
        },
      });
  }

  openSubstitute(row: Session): void {
    this.openMenuId.set(null);
    this.targetSession.set(row);
    this.modal.set('substitute');
  }

  submitSubstitute(value: SubstituteFormValue): void {
    const target = this.targetSession();
    if (!target || this.saving()) return;
    this.saving.set(true);
    this.sessionsApi.substitute(target.id, value.taId, value.changeReason.trim()).subscribe({
      next: () => {
        this.saving.set(false);
        this.modal.set(null);
        this.loadSessions();
      },
      error: (err) => {
        this.saving.set(false);
      },
    });
  }

  closeModal(): void {
    this.modal.set(null);
  }
}
