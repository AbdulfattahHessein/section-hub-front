import { BreakpointObserver } from '@angular/cdk/layout';
import { Tab, TabList, TabPanel, TabPanels, Tabs } from '@openng/optimus-ui/tabs';
import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { ConfirmationService, MenuItem } from '@openng/optimus-ui/api';
import { DOCUMENT } from '@angular/common';
import { viewChild } from '@angular/core';
import { Menu } from '@openng/optimus-ui/menu';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { ConfirmDialog } from '@openng/optimus-ui/confirmdialog';
import { Paginator, PaginatorState } from '@openng/optimus-ui/paginator';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { Skeleton } from '@openng/optimus-ui/skeleton';
import { LoadingPanelComponent } from '../../../../shared/loading/loading-panel.component';
import { Tag } from '@openng/optimus-ui/tag';
import { Tooltip } from '@openng/optimus-ui/tooltip';
import { map, type Observable } from 'rxjs';
import { HasPermissionDirective } from '../../../../core/auth/has-permission.directive';
import { AppPermissions } from '../../../../core/auth/permissions';
import { UserType } from '../../../../core/auth/user-type';
import {
  PersonOption as LookupPerson,
  LookupService,
  VenueOption,
} from '../../../../core/lookup/lookup.service';
import { DisableWhenArchivedDirective } from '../../../../shared/disable-when-archived/disable-when-archived.directive';
import { TermTypePipe } from '../../../../shared/pipes/term-type.pipe';
import { SessionStatus } from '../../../../shared/models/sections.enums';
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
import {
  SectionAbsence,
} from '../../../attendance/models/attendance.models';
import { AttendanceService } from '../../../attendance/services/attendance.service';
import {
  RosterEntry,
  Section,
  Session,
  Slot,
  SlotSaveResult,
} from '../../models/section.models';
import { SessionState, sessionState } from '../../../../shared/utils/session-state';
import { EnrollmentsService } from '../../services/enrollments.service';
import { SectionsService } from '../../services/sections.service';
import { SessionsService } from '../../services/sessions.service';
import { SlotsService } from '../../services/slots.service';
import { refuseIfForbidden } from '../../../../shared/utils/load-error';

type ModalKind =
  null | 'slot' | 'enroll' | 'enroll-import' | 'session' | 'makeup' | 'update' | 'substitute';

type SectionView = 'table' | 'cards';

/**
 * Section workspace: one card holding the identity header, the three lists
 * (slots / roster / sessions) and every dialog they open. The roster and the
 * sessions are paged in the browser — the API returns the whole list for a
 * section — while the session counters stay section-level and reload after any
 * mutation.
 */
@Component({
  selector: 'app-section-details',

  imports: [LoadingPanelComponent, 
    FormsModule,
    RouterLink,
    TranslatePipe,
    HasPermissionDirective,
    DisableWhenArchivedDirective,
    Tab,
    TabPanels,
    TabList,
    TabPanel,
    Tabs,
    ButtonDirective,
    ConfirmDialog,
    Paginator,
    SelectButton,
    Skeleton,
    Tag,
    Tooltip,
    Menu,
    TermTypePipe,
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
  // Optimus' confirmation service is not `providedIn: 'root'`; scoping it to
  // this page keeps the dialog and its state local.
  providers: [ConfirmationService],
})
export class SectionDetailsComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly doc = inject(DOCUMENT);

  /**
   * The section's own sheet across the term, as a file. The server decides the scope: a section
   * the caller cannot see answers 403, so the menu only has to exist where the page does.
   */
  private readonly sheetMenu = viewChild<Menu>('sheetMenu');
  readonly sheetItems: MenuItem[] = [
    { label: 'PDF', command: () => this.downloadSheet('pdf') },
    { label: 'Excel', command: () => this.downloadSheet('xlsx') },
  ];

  openSheetMenu(event: Event) {
    this.sheetMenu()?.toggle(event);
  }

  downloadSheet(format: 'pdf' | 'xlsx') {
    const id = this.section()?.id;
    if (!id) return;

    this.attendanceApi.downloadSectionSheet(id, format).subscribe({
      next: (res) => {
        const blob = res.body;
        if (!blob) return;
        const named = /filename="?([^";]+)"?/.exec(
          res.headers.get('content-disposition') ?? '',
        )?.[1];
        const url = URL.createObjectURL(blob);
        const anchor = this.doc.createElement('a');
        anchor.href = url;
        anchor.download = named ?? `section-sheet.${format}`;
        anchor.click();
        URL.revokeObjectURL(url);
      },
      error: () => this.sheetFailed.set(true),
    });
  }

  readonly sheetFailed = signal(false);
  private readonly api = inject(SectionsService);
  private readonly attendanceApi = inject(AttendanceService);

  /**
   * The student's own absence standing in this section. Empty for staff — the endpoint
   * answers with the caller's own enrollments, and a TA has none.
   */
  readonly myAbsence = signal<SectionAbsence | null>(null);
  private readonly slotsApi = inject(SlotsService);
  private readonly sessionsApi = inject(SessionsService);
  private readonly enrollApi = inject(EnrollmentsService);
  private readonly lookup = inject(LookupService);
  private readonly translate = inject(TranslateService);
  private readonly confirmation = inject(ConfirmationService);
  private readonly breakpoints = inject(BreakpointObserver);

  /** Labels are resolved with `instant`, so re-run when a file lands. */
  private readonly langChanged = toSignal(this.translate.onLangChange, { initialValue: null });

  readonly tab = signal<string>('slots');
  readonly P = AppPermissions;
  readonly SessionStatus = SessionStatus;

  readonly sectionId = signal('');
  readonly section = signal<Section | null>(null);
  readonly slots = signal<Slot[]>([]);

  /** What the last saved slot collided with - shown inline, because the save went through. */
  readonly slotWarnings = signal<string[]>([]);
  readonly roster = signal<RosterEntry[]>([]);
  /** Every session the section has; the tile counters and the list both read from it. */
  private readonly allSessions = signal<Session[]>([]);
  readonly filterState = signal<SessionState | null>(null);
  readonly SessionState = SessionState;
  /** The rows the table/cards show: the section's sessions, narrowed by the tile filter. */
  readonly sessions = computed(() => {
    const state = this.filterState();
    const rows = this.allSessions();
    return state === null ? rows : rows.filter((s) => sessionState(s) === state);
  });
  /**
   * Tile counters counted from the same rows the list shows, so a number and the page it
   * opens can never disagree. "مجدول" here means still ahead: a date that has passed is
   * either منعقدة (signed off) or بانتظار الاعتماد (waiting for that sign-off).
   */
  readonly sessionStats = computed(() => {
    const rows = this.allSessions();
    const count = (state: SessionState) => rows.filter((s) => sessionState(s) === state).length;
    return {
      total: rows.length,
      upcoming: count(SessionState.Ahead),
      pendingApproval: count(SessionState.PendingApproval),
      held: count(SessionState.Held),
      rescheduled: count(SessionState.Rescheduled),
      cancelled: count(SessionState.Cancelled),
    };
  });
  readonly venues = signal<VenueOption[]>([]);
  readonly tas = signal<LookupPerson[]>([]);
  readonly students = signal<LookupPerson[]>([]);
  readonly loading = signal(false);
  /** A load that failed for a reason other than a refusal; the page says so instead of going blank. */
  readonly failed = signal(false);

  readonly modal = signal<ModalKind>(null);
  readonly editingSlot = signal<Slot | null>(null);
  readonly targetSession = signal<Session | null>(null);
  /** The session a makeup is being created for, when the TA started from its row. */
  readonly makeupTarget = signal<Session | null>(null);
  readonly saving = signal(false);

  /** Phones default to the card view; the switch overrides it from then on. */
  private readonly isWide = toSignal(
    this.breakpoints.observe('(min-width: 40rem)').pipe(map((state) => state.matches)),
    { initialValue: this.breakpoints.isMatched('(min-width: 40rem)') },
  );
  protected readonly viewOverride = signal<SectionView | null>(null);
  readonly view = computed<SectionView>(
    () => this.viewOverride() ?? (this.isWide() ? 'table' : 'cards'),
  );

  protected readonly viewOptions = computed(() => {
    this.langChanged();
    return [
      {
        label: this.translate.instant('view.table'),
        value: 'table' as SectionView,
        icon: 'pi pi-table',
      },
      {
        label: this.translate.instant('view.cards'),
        value: 'cards' as SectionView,
        icon: 'pi pi-th-large',
      },
    ];
  });

  // Client-side pagination — the API returns the whole roster / session list.
  readonly rosterPage = signal(1);
  readonly rosterPageSize = signal(10);
  readonly rosterPageCount = computed(() =>
    Math.max(1, Math.ceil(this.roster().length / this.rosterPageSize())),
  );
  readonly rosterPageSafe = computed(() => Math.min(this.rosterPage(), this.rosterPageCount()));
  readonly pagedRoster = computed(() => {
    const start = (this.rosterPageSafe() - 1) * this.rosterPageSize();
    return this.roster().slice(start, start + this.rosterPageSize());
  });

  readonly sessionsPage = signal(1);
  readonly sessionsPageSize = signal(10);
  readonly sessionsPageCount = computed(() =>
    Math.max(1, Math.ceil(this.sessions().length / this.sessionsPageSize())),
  );
  readonly sessionsPageSafe = computed(() =>
    Math.min(this.sessionsPage(), this.sessionsPageCount()),
  );
  readonly pagedSessions = computed(() => {
    const start = (this.sessionsPageSafe() - 1) * this.sessionsPageSize();
    return this.sessions().slice(start, start + this.sessionsPageSize());
  });

  constructor() {
    const id = this.route.snapshot.paramMap.get('id') ?? '';
    this.sectionId.set(id);
    this.loadMyAbsence(id);
    this.lookup.venues().subscribe({ next: (v) => this.venues.set(v) });
    this.lookup
      .people({ userType: UserType.TeachingAssistant })
      .subscribe({ next: (t) => this.tas.set(t) });
    this.lookup
      .people({ userType: UserType.Student })
      .subscribe({ next: (s) => this.students.set(s) });
    this.loadAll();
    // The tile filter narrows rows that are already loaded, so it only resets the page.
    effect(() => {
      this.filterState();
      untracked(() => this.sessionsPage.set(1));
    });
  }

  /** Seats still free in this section. */
  freeSeats(s: { enrolled: number; maxCapacity: number }): number {
    return Math.max(0, s.maxCapacity - s.enrolled);
  }

  /** How full the section is, as a whole percent. */
  fillPercent(s: { enrolled: number; maxCapacity: number }): number {
    return s.maxCapacity > 0 ? Math.round((s.enrolled / s.maxCapacity) * 100) : 0;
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
      },
      error: (err) => {
        this.loading.set(false);
        if (!refuseIfForbidden(err, this.router)) this.failed.set(true);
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
    this.sessionsApi.list(this.sectionId()).subscribe({
      next: (r) => {
        this.allSessions.set(r);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
      },
    });
  }

  /** Share of the section's sessions a counter represents. */
  share(part: number) {
    const total = this.sessionStats().total;
    if (!total) return '0%';
    return `${Math.round((part / total) * 100)}%`;
  }

  /** Reload the session list after any mutation; the counters follow it. */
  private refreshSessions() {
    this.loadSessions();
  }

  /** Clicking a counter toggles its filter. */
  toggleStateFilter(state: SessionState) {
    this.filterState.update((v) => (v === state ? null : state));
  }

  onRosterPage(event: PaginatorState) {
    const rows = event.rows ?? this.rosterPageSize();
    const first = event.first ?? 0;
    this.rosterPageSize.set(rows);
    this.rosterPage.set(Math.floor(first / Math.max(rows, 1)) + 1);
  }

  onSessionsPage(event: PaginatorState) {
    const rows = event.rows ?? this.sessionsPageSize();
    const first = event.first ?? 0;
    this.sessionsPageSize.set(rows);
    this.sessionsPage.set(Math.floor(first / Math.max(rows, 1)) + 1);
  }

  // ---------- slots ----------
  openSlotCreate() {
    this.editingSlot.set(null);
    this.slotWarnings.set([]);
    this.modal.set('slot');
  }

  openSlotEdit(row: Slot) {
    this.editingSlot.set(row);
    this.slotWarnings.set([]);
    this.modal.set('slot');
  }

  submitSlot(value: SlotFormValue) {
    if (this.saving()) return;
    this.saving.set(true);
    const req: Observable<SlotSaveResult> = this.editingSlot()
      ? this.slotsApi.update(this.editingSlot()!.id, value)
      : this.slotsApi.create({ ...value, sectionId: this.sectionId() });
    req.subscribe({
      next: (saved) => {
        this.saving.set(false);
        this.modal.set(null);
        // A clash does not block the save, so the row is already written: say what it collides
        // with instead of pretending the timetable is clean.
        this.slotWarnings.set(saved.warnings.map((w) => w.message));
        this.loadSlots();
      },
      error: () => {
        this.saving.set(false);
      },
    });
  }

  askDeleteSlot(row: Slot) {
    const name = `${row.venueName} · ${row.startTime.slice(0, 5)}–${row.endTime.slice(0, 5)}`;
    this.confirmation.confirm({
      header: this.translate.instant('sections.deleteSlotTitle'),
      message: this.translate.instant('sections.deleteSlotOne', { name }),
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: this.translate.instant('common.confirmYes'),
      rejectLabel: this.translate.instant('common.cancel'),
      acceptButtonStyleClass: 'p-button-danger',
      rejectButtonStyleClass: 'p-button-text',
      accept: () => this.deleteSlot(row),
    });
  }

  private deleteSlot(row: Slot) {
    this.slotsApi.delete(row.id).subscribe({ next: () => this.loadSlots() });
  }

  askDeleteSession(row: Session) {
    this.confirmation.confirm({
      header: this.translate.instant('sections.deleteSessionTitle'),
      message: this.translate.instant('sections.deleteSessionOne', { week: row.weekNumber }),
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: this.translate.instant('common.confirmYes'),
      rejectLabel: this.translate.instant('common.cancel'),
      acceptButtonStyleClass: 'p-button-danger',
      rejectButtonStyleClass: 'p-button-text',
      accept: () => this.deleteSession(row),
    });
  }

  private deleteSession(row: Session) {
    this.sessionsApi.delete(row.id).subscribe({ next: () => this.refreshSessions() });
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
      error: () => {
        this.saving.set(false);
      },
    });
  }

  askUnenroll(row: RosterEntry) {
    this.confirmation.confirm({
      header: this.translate.instant('sections.unenrollTitle'),
      message: this.translate.instant('sections.unenrollOne', { name: row.name }),
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: this.translate.instant('common.yes'),
      rejectLabel: this.translate.instant('common.cancel'),
      acceptButtonStyleClass: 'p-button-danger',
      rejectButtonStyleClass: 'p-button-text',
      accept: () => this.unenroll(row),
    });
  }

  private unenroll(row: RosterEntry) {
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
      error: () => {
        this.saving.set(false);
      },
    });
  }

  openMakeup(target?: Session) {
    this.makeupTarget.set(target ?? null);
    this.modal.set('makeup');
  }

  submitMakeup(value: MakeupFormValue) {
    if (this.saving()) return;
    this.saving.set(true);
    this.sessionsApi.makeup({ sectionId: this.sectionId(), ...value }).subscribe({
      next: () => {
        this.saving.set(false);
        this.modal.set(null);
        this.makeupTarget.set(null);
        this.refreshSessions();
      },
      error: () => {
        this.saving.set(false);
      },
    });
  }

  openUpdate(row: Session) {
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
        error: () => {
          this.saving.set(false);
        },
      });
  }

  openSubstitute(row: Session) {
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
      error: () => {
        this.saving.set(false);
      },
    });
  }

  closeModal() {
    this.modal.set(null);
    this.makeupTarget.set(null);
  }

  /** The banner the student sees when this section is past the absence line. */
  private loadMyAbsence(sectionId: string) {
    if (!sectionId) return;
    this.attendanceApi.absenceWatch().subscribe({
      next: (watch) =>
        this.myAbsence.set(watch.sections.find((s) => s.sectionId === sectionId) ?? null),
      error: () => this.myAbsence.set(null),
    });
  }
}
