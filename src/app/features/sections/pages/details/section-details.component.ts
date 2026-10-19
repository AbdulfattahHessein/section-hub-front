import { Component, HostListener, effect, inject, signal, untracked } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import type { Observable } from 'rxjs';
import { HasPermissionDirective } from '../../../../core/auth/has-permission.directive';
import { AppPermissions } from '../../../../core/auth/permissions';
import { UserType } from '../../../../core/auth/user-type';
import {
  PersonOption as LookupPerson,
  LookupService,
  VenueOption,
} from '../../../../core/lookup/lookup.service';
import { DisableWhenArchivedDirective } from '../../../../shared/disable-when-archived/disable-when-archived.directive';
import { StatCardComponent } from '../../../../shared/stat-card/stat-card.component';
import { ViewSwitchComponent } from '../../../../shared/view-switch/view-switch.component';
import { EnrollModalComponent } from '../../components/enroll-modal/enroll-modal.component';
import { EnrollImportModalComponent } from '../../components/enroll-import-modal/enroll-import-modal.component';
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
import { RosterEntry, Section, Session, SessionStats, Slot } from '../../models/section.models';
import { SessionStatus } from '../../../../shared/models/sections.enums';
import { EnrollmentsService } from '../../services/enrollments.service';
import { SectionsService } from '../../services/sections.service';
import { SessionsService } from '../../services/sessions.service';
import { SlotsService } from '../../services/slots.service';

type ModalKind =
  null | 'slot' | 'enroll' | 'enroll-import' | 'session' | 'makeup' | 'update' | 'substitute';

@Component({
  selector: 'app-section-details',

  imports: [
    RouterLink,
    TranslatePipe,
    HasPermissionDirective,
    DisableWhenArchivedDirective,
    ViewSwitchComponent,
    StatCardComponent,
    SlotTableComponent,
    SlotCardsComponent,
    SlotFormModalComponent,
    RosterTableComponent,
    RosterCardsComponent,
    EnrollModalComponent,
    EnrollImportModalComponent,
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
  readonly SessionStatus = SessionStatus;

  readonly sectionId = signal('');
  readonly section = signal<Section | null>(null);
  readonly slots = signal<Slot[]>([]);
  readonly roster = signal<RosterEntry[]>([]);
  readonly sessions = signal<Session[]>([]);
  readonly filterStatus = signal<SessionStatus | null>(null);
  readonly sessionStats = signal<SessionStats | null>(null);
  readonly sessionStatsLoading = signal(false);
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
  closeMenu() {
    this.openMenuId.set(null);
  }

  @HostListener('document:keydown.escape')
  closeMenuOnEscape() {
    this.openMenuId.set(null);
  }

  toggleMenu(id: string) {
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
    // Status filter reloads sessions only (counters are section-level).
    effect(() => {
      this.filterStatus();
      if (!this.section()) return;
      untracked(() => this.loadSessions());
    });
  }

  loadAll() {
    const id = this.sectionId();
    if (!id) return;
    this.loading.set(true);
    this.api.get(id).subscribe({
      next: (s) => {
        this.section.set(s);
        this.loadSlots();
        this.loadRoster();
        this.loadSessions();
        this.loadSessionStats();
      },
      error: (err) => {
        this.loading.set(false);
      },
    });
  }

  loadSlots() {
    this.slotsApi.list(this.sectionId()).subscribe({ next: (r) => this.slots.set(r) });
  }

  loadRoster() {
    this.enrollApi.roster(this.sectionId()).subscribe({ next: (r) => this.roster.set(r) });
  }

  loadSessions() {
    this.sessionsApi.list(this.sectionId(), undefined, this.filterStatus() ?? undefined).subscribe({
      next: (r) => {
        this.sessions.set(r);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
      },
    });
  }

  share(part: number) {
    const total = this.sessionStats()?.total ?? 0;
    if (!total) return '0%';
    return `${Math.round((part / total) * 100)}%`;
  }

  /** Section-level session counters — hidden when loading fails. */
  loadSessionStats() {
    const id = this.sectionId();
    if (!id) {
      this.sessionStats.set(null);
      this.sessionStatsLoading.set(false);
      return;
    }
    this.sessionStatsLoading.set(true);
    this.sessionsApi.stats(id).subscribe({
      next: (s) => {
        this.sessionStats.set(s);
        this.sessionStatsLoading.set(false);
      },
      error: () => {
        this.sessionStatsLoading.set(false);
      },
    });
  }

  /** Reload sessions and their counters (after any session mutation). */
  private refreshSessions() {
    this.loadSessions();
    this.loadSessionStats();
  }

  /** Clicking a card toggles its status filter. */
  toggleStatusFilter(status: SessionStatus) {
    this.filterStatus.update((v) => (v === status ? null : status));
  }

  // ---------- slots ----------
  openSlotCreate() {
    this.editingSlot.set(null);
    this.modal.set('slot');
  }

  openSlotEdit(row: Slot) {
    this.openMenuId.set(null);
    this.editingSlot.set(row);
    this.modal.set('slot');
  }

  submitSlot(value: SlotFormValue) {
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

  deleteSlot(row: Slot) {
    this.openMenuId.set(null);
    this.slotsApi.delete(row.id).subscribe({
      next: () => this.loadSlots(),
    });
  }

  deleteSession(row: Session) {
    this.openMenuId.set(null);
    this.sessionsApi.delete(row.id).subscribe({
      next: () => this.refreshSessions(),
    });
  }

  // ---------- roster ----------
  openEnroll() {
    this.modal.set('enroll');
  }

  openEnrollImport() {
    this.modal.set('enroll-import');
  }

  submitEnroll(studentId: string) {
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

  unenroll(row: RosterEntry) {
    this.enrollApi.unenroll(this.sectionId(), row.studentId).subscribe({
      next: () => this.loadRoster(),
    });
  }

  // ---------- sessions ----------
  openSessionCreate() {
    this.modal.set('session');
  }

  submitSession(value: SessionFormValue) {
    if (this.saving()) return;
    this.saving.set(true);
    this.sessionsApi.create({ sectionId: this.sectionId(), ...value }).subscribe({
      next: () => {
        this.saving.set(false);
        this.modal.set(null);
        this.refreshSessions();
      },
      error: (err) => {
        this.saving.set(false);
      },
    });
  }

  openMakeup() {
    this.modal.set('makeup');
  }

  submitMakeup(value: MakeupFormValue) {
    if (this.saving()) return;
    this.saving.set(true);
    this.sessionsApi.makeup({ sectionId: this.sectionId(), ...value }).subscribe({
      next: () => {
        this.saving.set(false);
        this.modal.set(null);
        this.refreshSessions();
      },
      error: (err) => {
        this.saving.set(false);
      },
    });
  }

  openUpdate(row: Session) {
    this.openMenuId.set(null);
    this.targetSession.set(row);
    this.modal.set('update');
  }

  submitUpdate(value: UpdateSessionFormValue) {
    const target = this.targetSession();
    if (!target || this.saving()) return;
    this.saving.set(true);
    this.sessionsApi
      .update(target.id, { ...value, changeReason: value.changeReason.trim() || null })
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.modal.set(null);
          this.refreshSessions();
        },
        error: (err) => {
          this.saving.set(false);
        },
      });
  }

  openSubstitute(row: Session) {
    this.openMenuId.set(null);
    this.targetSession.set(row);
    this.modal.set('substitute');
  }

  submitSubstitute(value: SubstituteFormValue) {
    const target = this.targetSession();
    if (!target || this.saving()) return;
    this.saving.set(true);
    this.sessionsApi.substitute(target.id, value.taId, value.changeReason.trim()).subscribe({
      next: () => {
        this.saving.set(false);
        this.modal.set(null);
        this.refreshSessions();
      },
      error: (err) => {
        this.saving.set(false);
      },
    });
  }

  closeModal() {
    this.modal.set(null);
  }
}
