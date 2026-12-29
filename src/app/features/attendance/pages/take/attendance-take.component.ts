import { DOCUMENT } from '@angular/common';
import { BreakpointObserver } from '@angular/cdk/layout';
import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { HotToastService } from '@ngxpert/hot-toast';
import { map } from 'rxjs';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Paginator, PaginatorState } from '@openng/optimus-ui/paginator';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { Skeleton } from '@openng/optimus-ui/skeleton';
import { LoadingPanelComponent } from '../../../../shared/loading/loading-panel.component';
import { Tag } from '@openng/optimus-ui/tag';
import { Tooltip } from '@openng/optimus-ui/tooltip';
import { AuthStore } from '../../../../core/auth/auth.store';
import { HasPermissionDirective } from '../../../../core/auth/has-permission.directive';
import { AppPermissions } from '../../../../core/auth/permissions';
import { UserType } from '../../../../core/auth/user-type';
import {
  PersonOption as LookupPerson,
  LookupService,
} from '../../../../core/lookup/lookup.service';
import { DisableWhenArchivedDirective } from '../../../../shared/disable-when-archived/disable-when-archived.directive';
import { CsvExportService } from '../../../../shared/csv/csv-export.service';
import { MenuItem } from '@openng/optimus-ui/api';
import { Menu } from '@openng/optimus-ui/menu';
import { AttendanceStatus } from '../../../../shared/models/attendance.enums';
import { ResourceType } from '../../../../shared/models/curriculum.enums';
import { SessionStatus } from '../../../../shared/models/sections.enums';
import { LocalizedDatePipe } from '../../../../shared/pipes/localized-date.pipe';
import { SessionStatusPipe } from '../../../../shared/pipes/session-status.pipe';
import { ShortTimePipe } from '../../../../shared/pipes/short-time.pipe';
import { CurriculumWeek } from '../../../curriculum/models/curriculum.models';
import { CurriculumWeeksService } from '../../../curriculum/services/curriculum-weeks.service';
import { BonusFormValue, BonusModalComponent } from '../../../grading/components/bonus-modal/bonus-modal.component';
import { GradebookService } from '../../../grading/services/gradebook.service';
import { Session } from '../../../sections/models/section.models';
import { SessionsService } from '../../../sections/services/sessions.service';
import { sessionStatusSeverity } from '../../../sections/utils/session-status';
import { sessionStateKey, sessionStateSeverity } from '../../../../shared/utils/session-state';
import { AttendanceCardsComponent } from '../../components/attendance-cards/attendance-cards.component';
import { AttendanceTableComponent } from '../../components/attendance-table/attendance-table.component';
import { QrProgressComponent } from '../../components/qr-progress/qr-progress.component';
import { ExcuseModalComponent } from '../../components/excuse-modal/excuse-modal.component';
import { GuestModalComponent } from '../../components/guest-modal/guest-modal.component';
import {
  SignOffMode,
  SignOffModalComponent,
} from '../../components/sign-off-modal/sign-off-modal.component';
import { AttendanceMark, AttendanceRow, CheckInCodeState } from '../../models/attendance.models';
import { AttendanceService } from '../../services/attendance.service';

/** One row the TA has edited but not saved yet. */
interface PendingMark {
  status: AttendanceStatus;
  reason: string | null;
}

type SheetView = 'table' | 'cards';

/** The student an excuse reason is being written for. */
interface ExcuseTarget {
  studentId: string;
  name: string;
  reason: string | null;
}

/**
 * The marking sheet for one session. Everything the TA changes is staged in the
 * browser — one save writes the whole sheet — so the counters, the filters and
 * the "unsaved" bar all read the staged rows, not the saved ones. The roster is
 * returned whole by the API and paged here.
 */
@Component({
  selector: 'app-attendance-take',
  host: { '(window:beforeunload)': 'onBeforeUnload($event)' },
  imports: [LoadingPanelComponent, 
    RouterLink,
    FormsModule,
    TranslatePipe,
    HasPermissionDirective,
    DisableWhenArchivedDirective,
    ButtonDirective,
    Menu,
    InputText,
    Paginator,
    SelectButton,
    Skeleton,
    Tag,
    Tooltip,
    LocalizedDatePipe,
    SessionStatusPipe,
    ShortTimePipe,
    AttendanceTableComponent,
    QrProgressComponent,
    AttendanceCardsComponent,
    GuestModalComponent,
    ExcuseModalComponent,
    SignOffModalComponent,
    BonusModalComponent,
  ],
  templateUrl: './attendance-take.component.html',
})
export class AttendanceTakeComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly api = inject(AttendanceService);
  private readonly sessionsApi = inject(SessionsService);
  private readonly lookup = inject(LookupService);
  private readonly curriculum = inject(CurriculumWeeksService);
  private readonly gradebook = inject(GradebookService);
  private readonly translate = inject(TranslateService);
  private readonly toast = inject(HotToastService);
  private readonly breakpoints = inject(BreakpointObserver);
  private readonly destroyRef = inject(DestroyRef);
  private readonly csv = inject(CsvExportService);
  private readonly doc = inject(DOCUMENT);
  readonly auth = inject(AuthStore);
  readonly P = AppPermissions;
  readonly AttendanceStatus = AttendanceStatus;

  /** Labels are resolved with `instant`, so re-run when a file lands. */
  private readonly langChanged = toSignal(this.translate.onLangChange, { initialValue: null });

  readonly statuses = [
    AttendanceStatus.Present,
    AttendanceStatus.Absent,
    AttendanceStatus.Late,
    AttendanceStatus.Excused,
  ];

  readonly sessionId = signal('');
  readonly session = signal<Session | null>(null);
  /**
   * Why the sheet could not open. A refused session (403) and a missing one (404)
   * are different facts, and both used to leave the page blank under the header.
   */
  readonly loadError = signal<'forbidden' | 'missing' | 'failed' | null>(null);
  /** A cancelled session never took place, so its roster is history. */
  readonly cancelled = computed(() => this.session()?.status === SessionStatus.Cancelled);
  /** A signed-off sheet is frozen until it is reopened with a reason. */
  readonly closed = computed(() => !!this.session()?.attendanceClosedAt);
  readonly canMark = computed(
    () => this.auth.has(this.P.attendanceCreate) && !this.cancelled() && !this.closed(),
  );
  /** Closing needs marks on the sheet and nothing still staging in the bar. */
  readonly canApprove = computed(() => {
    if (this.cancelled() || this.closed() || this.dirtyCount() > 0) return false;
    const c = this.counts();
    // A signed sheet publishes numbers, so it has to be complete: the backend
    // refuses a roster row without a status.
    return c.total > 0 && c.unmarked === 0;
  });

  readonly rows = signal<AttendanceRow[]>([]);
  readonly filterStatus = signal<AttendanceStatus | 'unmarked' | null>(null);

  /** Free text over the sheet: a name or a university code, whichever the TA remembers. */
  readonly searchTerm = signal('');
  readonly students = signal<LookupPerson[]>([]);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly guestOpen = signal(false);
  readonly guestSaving = signal(false);
  readonly excuseTarget = signal<ExcuseTarget | null>(null);
  readonly signOffMode = signal<SignOffMode | null>(null);
  readonly signOffSaving = signal(false);

  /**
   * QR check-in: the code this session has open, if any. Students confirm on their own phones
   * and the rows land on the sheet below, so the panel polls while a window is live.
   */
  readonly checkIn = signal<CheckInCodeState | null>(null);
  readonly qrOpen = signal(false);
  readonly qrBusy = signal(false);
  private pollTimer: ReturnType<typeof setInterval> | null = null;

  /**
   * Seconds until the code on screen stops being current. The panel counts down to the step
   * boundary and fetches the next code itself, so the QR swaps in place without a reload and
   * without the TA pressing anything.
   */
  readonly secondsLeft = signal(0);

  /** The QR blown up to fill the screen, for a projector at the front of the room. */
  readonly projecting = signal(false);
  readonly rotateSeconds = computed(() => this.checkIn()?.rotateSeconds ?? 30);
  private tickTimer: ReturnType<typeof setInterval> | null = null;

  /** The week's material, so the TA can see what they are about to teach. */
  readonly week = signal<CurriculumWeek | null>(null);
  readonly weekOpen = signal(true);

  /** The student a bonus is being written for. */
  readonly bonusTarget = signal<AttendanceRow | null>(null);
  readonly bonusSaving = signal(false);

  /**
   * The sheet is edited locally and saved once. A session is mostly "everyone came":
   * the TA stages the exceptions, one save writes the whole sheet.
   */
  readonly pending = signal<Record<string, PendingMark>>({});
  readonly dirtyCount = computed(() => Object.keys(this.pending()).length);
  readonly dirtyIds = computed(() => new Set(Object.keys(this.pending())));

  /** Saved rows with the pending edits laid over them — what the screen shows. */
  readonly sheet = computed(() => {
    const pending = this.pending();
    return this.rows().map((row) => {
      const change = pending[row.studentId];
      return change ? { ...row, status: change.status, excusedReason: change.reason } : row;
    });
  });

  /** Phones default to the card view; the switch overrides it from then on. */
  private readonly isWide = toSignal(
    this.breakpoints.observe('(min-width: 40rem)').pipe(map((state) => state.matches)),
    { initialValue: this.breakpoints.isMatched('(min-width: 40rem)') },
  );
  protected readonly viewOverride = signal<SheetView | null>(null);
  readonly view = computed<SheetView>(
    () => this.viewOverride() ?? (this.isWide() ? 'table' : 'cards'),
  );

  protected readonly viewOptions = computed(() => {
    this.langChanged();
    return [
      {
        label: this.translate.instant('view.table'),
        value: 'table' as SheetView,
        icon: 'pi pi-table',
      },
      {
        label: this.translate.instant('view.cards'),
        value: 'cards' as SheetView,
        icon: 'pi pi-th-large',
      },
    ];
  });

  // Client-side pagination — the API returns the whole roster for the session.
  readonly page = signal(1);
  readonly pageSize = signal(10);
  readonly pageCount = computed(() =>
    Math.max(1, Math.ceil(this.filteredRows().length / this.pageSize())),
  );
  readonly pageSafe = computed(() => Math.min(this.page(), this.pageCount()));
  readonly pagedRows = computed(() => {
    const start = (this.pageSafe() - 1) * this.pageSize();
    return this.filteredRows().slice(start, start + this.pageSize());
  });

  constructor() {
    const id = this.route.snapshot.paramMap.get('sessionId') ?? '';
    this.sessionId.set(id);
    this.loadSession();
    this.lookup
      .people({ userType: UserType.Student })
      .subscribe({ next: (s) => this.students.set(s) });
    this.load();
    this.loadCheckIn();
    this.destroyRef.onDestroy(() => {
      this.stopPolling();
      this.stopTicking();
    });
  }

  get presentCount() {
    return this.counts().present;
  }

  /** Session counters computed from the sheet — they move as soon as a row is staged. */
  readonly counts = computed(() => {
    let present = 0;
    let absent = 0;
    let late = 0;
    let excused = 0;
    for (const r of this.sheet()) {
      switch (r.status) {
        case AttendanceStatus.Present:
          present++;
          break;
        case AttendanceStatus.Absent:
          absent++;
          break;
        case AttendanceStatus.Late:
          late++;
          break;
        case AttendanceStatus.Excused:
          excused++;
          break;
      }
    }
    const total = this.sheet().length;
    return {
      total,
      present,
      absent,
      late,
      excused,
      unmarked: total - present - absent - late - excused,
    };
  });

  share(part: number) {
    const total = this.counts().total;
    if (!total) return '0%';
    return `${Math.round((part / total) * 100)}%`;
  }

  /** Rows shown follow the counter filter — counters always cover everything. */
  readonly filteredRows = computed(() => {
    const f = this.filterStatus();
    const term = this.searchTerm().trim().toLowerCase();

    let rows = this.sheet();
    if (f === 'unmarked') rows = rows.filter((r) => r.status == null);
    else if (f !== null) rows = rows.filter((r) => r.status === f);

    if (term) {
      rows = rows.filter(
        (r) =>
          r.name.toLowerCase().includes(term) ||
          (r.universityCode ?? '').toLowerCase().includes(term),
      );
    }

    return rows;
  });

  /** Clicking a counter toggles its filter; the list goes back to page one. */
  toggleStatusFilter(status: AttendanceStatus | 'unmarked') {
    this.filterStatus.update((v) => (v === status ? null : status));
    this.page.set(1);
  }

  clearFilters() {
    this.filterStatus.set(null);
    this.searchTerm.set('');
    this.page.set(1);
  }

  onPage(event: PaginatorState) {
    const rows = event.rows ?? this.pageSize();
    const first = event.first ?? 0;
    this.pageSize.set(rows);
    this.page.set(Math.floor(first / Math.max(rows, 1)) + 1);
  }

  /** 403 and 404 say different things to the person reading them, so keep them apart. */
  private errorKind(err: unknown): 'forbidden' | 'missing' | 'failed' {
    const status = (err as { status?: number } | null)?.status;
    if (status === 403) return 'forbidden';
    if (status === 404) return 'missing';
    return 'failed';
  }

  /** `silent` skips the skeleton: a background refresh must not flash over a live sheet. */
  load(silent = false) {
    const id = this.sessionId();
    if (!id) return;
    if (!silent) this.loading.set(true);
    this.api.getSession(id).subscribe({
      next: (rows) => {
        this.rows.set(rows);
        this.loadError.set(null);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.loadError.set(this.errorKind(err));
      },
    });
  }

  /** The sign-off lives on the session, not on a roster row, so it is re-read after every move. */
  loadSession() {
    const id = this.sessionId();
    if (!id) return;
    this.sessionsApi.get(id).subscribe({
      next: (s) => {
        this.session.set(s);
        this.loadWeek(s);
      },
      error: (err) => this.loadError.set(this.errorKind(err)),
    });
  }

  /**
   * The unified week content for this session's offering and week. A TA without the
   * curriculum permission simply gets nothing (the API answers 403) - the sheet still works.
   */
  private loadWeek(session: Session) {
    // Cleared before the request, not after it: a session whose week the curriculum does not
    // define must show no block at all, and leaving the previous one on screen under a new
    // session reads as if that week's content belonged to this session.
    this.week.set(null);
    if (!session.courseOfferingId) return;
    this.curriculum.list(session.courseOfferingId).subscribe({
      next: (weeks) =>
        this.week.set(weeks.find((w) => w.weekNumber === session.weekNumber) ?? null),
      error: () => this.week.set(null),
    });
  }

  toggleWeek() {
    this.weekOpen.update((open) => !open);
  }

  resourceIcon(type: ResourceType) {
    switch (type) {
      case ResourceType.Pdf:
        return 'pi pi-file-pdf';
      case ResourceType.Slides:
        return 'pi pi-images';
      case ResourceType.Video:
        return 'pi pi-video';
      case ResourceType.Link:
        return 'pi pi-link';
      default:
        return 'pi pi-file';
    }
  }

  /** Bonus is a grade write, so it follows the sheet's state: open, not cancelled. */
  openBonus(row: AttendanceRow) {
    if (!this.canMark() || !this.auth.has(this.P.bonusCreate)) return;
    this.bonusTarget.set(row);
  }

  submitBonus(value: BonusFormValue) {
    const target = this.bonusTarget();
    const session = this.session();
    if (!target || !session || this.bonusSaving()) return;

    this.bonusSaving.set(true);
    this.gradebook
      .grantBonus(session.courseOfferingId, target.studentId, value.points, value.reason, session.id)
      .subscribe({
        next: () => {
          this.bonusSaving.set(false);
          this.bonusTarget.set(null);
          this.toast.success(this.translate.instant('attendance.bonusSaved'));
        },
        error: () => this.bonusSaving.set(false),
      });
  }

  /** "Excused" is the only status with a reason, so it opens the excuse dialog. */
  onMark(m: AttendanceMark) {
    if (!this.canMark()) return;
    if (m.status === AttendanceStatus.Excused) {
      const row = this.sheet().find((r) => r.studentId === m.studentId);
      this.excuseTarget.set({
        studentId: m.studentId,
        name: row?.name ?? '',
        reason: row?.excusedReason ?? null,
      });
      return;
    }
    this.stage(m);
  }

  submitExcuse(reason: string) {
    const target = this.excuseTarget();
    if (!target) return;
    this.stage({ studentId: target.studentId, status: AttendanceStatus.Excused, reason });
    this.excuseTarget.set(null);
  }

  /** Stage one row. Staging back to the saved value clears the change instead of keeping it. */
  stage(m: AttendanceMark) {
    if (!this.canMark()) return;
    const saved = this.rows().find((r) => r.studentId === m.studentId);
    const reason = m.reason?.trim() || null;
    this.pending.update((pending) => {
      const next = { ...pending };
      if (saved && saved.status === m.status && (saved.excusedReason ?? null) === reason) {
        delete next[m.studentId];
      } else {
        next[m.studentId] = { status: m.status, reason };
      }
      return next;
    });
  }

  /** One tap for the common case; the exceptions are still staged on top. */
  markAll() {
    if (!this.canMark()) return;
    const unmarked = this.sheet().filter((r) => !r.status);
    if (!unmarked.length) {
      this.toast.success(this.translate.instant('attendance.markedNone'));
      return;
    }
    this.pending.update((pending) => {
      const next = { ...pending };
      for (const row of unmarked) {
        next[row.studentId] = { status: AttendanceStatus.Present, reason: null };
      }
      return next;
    });
    this.toast.success(this.translate.instant('attendance.stagedAll', { count: unmarked.length }));
  }

  /** One tap for the leftover rows: a sheet is signed off complete or not at all. */
  markRemainingAbsent() {
    if (!this.canMark()) return;
    const unmarked = this.sheet().filter((r) => !r.status);
    if (!unmarked.length) {
      this.toast.success(this.translate.instant('attendance.markedNone'));
      return;
    }
    this.pending.update((pending) => {
      const next = { ...pending };
      for (const row of unmarked) {
        next[row.studentId] = { status: AttendanceStatus.Absent, reason: null };
      }
      return next;
    });
    this.toast.success(this.translate.instant('attendance.stagedAbsent', { count: unmarked.length }));
  }

  saveSheet() {
    if (!this.canMark() || this.saving()) return;
    const marks = Object.entries(this.pending()).map(([studentId, change]) => ({
      studentId,
      status: change.status,
      excusedReason: change.reason,
    }));
    if (!marks.length) return;
    this.saving.set(true);
    this.api.saveSheet(this.sessionId(), marks).subscribe({
      next: (saved) => {
        this.saving.set(false);
        this.pending.set({});
        this.toast.success(this.translate.instant('attendance.savedCount', { count: saved }));
        this.load();
      },
      error: () => {
        this.saving.set(false);
      },
    });
  }

  discard() {
    if (!this.dirtyCount()) return;
    this.pending.set({});
    this.toast.success(this.translate.instant('attendance.discarded'));
  }

  /** Guard hook: leave only after the TA confirms the sheet will be lost. */
  hasUnsavedChanges() {
    return this.dirtyCount() > 0;
  }

  onBeforeUnload(event: BeforeUnloadEvent) {
    if (!this.hasUnsavedChanges()) return;
    event.preventDefault();
    event.returnValue = '';
  }

  openGuest() {
    if (this.cancelled() || this.closed()) return;
    this.guestOpen.set(true);
  }

  submitGuest(studentId: string) {
    if (this.guestSaving() || this.cancelled() || this.closed()) return;
    this.guestSaving.set(true);
    this.api.mark(this.sessionId(), studentId, AttendanceStatus.Present, null).subscribe({
      next: () => {
        this.guestSaving.set(false);
        this.guestOpen.set(false);
        this.load();
      },
      error: () => {
        this.guestSaving.set(false);
      },
    });
  }

  openSignOff(mode: SignOffMode) {
    this.signOffMode.set(mode);
  }

  /** Close the sheet, or reopen it with the reason the dialog collected. */
  confirmSignOff(reason: string | null) {
    const mode = this.signOffMode();
    if (!mode || this.signOffSaving()) return;

    this.signOffSaving.set(true);
    const request =
      mode === 'close'
        ? this.api.closeSession(this.sessionId())
        : this.api.reopenSession(this.sessionId(), reason ?? '');

    request.subscribe({
      next: () => {
        this.signOffSaving.set(false);
        this.signOffMode.set(null);
        // A closed sheet has nothing left in the bar; reopening starts from what is saved.
        this.pending.set({});
        this.toast.success(
          this.translate.instant(mode === 'close' ? 'attendance.approved' : 'attendance.reopened'),
        );
        // A signed sheet cannot take QR confirmations, so the window ends with it.
        if (mode === 'close') {
          this.stopPolling();
          this.checkIn.set(null);
        }
        this.loadSession();
        this.load();
      },
      error: () => {
        this.signOffSaving.set(false);
      },
    });
  }

  // ---- QR check-in -------------------------------------------------------

  /** Restores a window that is still live, so a reload keeps the QR on screen. */
  loadCheckIn() {
    const id = this.sessionId();
    if (!id || !this.auth.has(this.P.attendanceCreate)) return;
    this.api.getCheckIn(id).subscribe({
      next: (state) => {
        this.checkIn.set(state);
        if (state.isOpen) {
          this.startPolling();
          this.startTicking();
        }
      },
      error: () => this.checkIn.set(null),
    });
  }

  /** The window's end, in the reader's own clock — the QR is on screen, not in a table. */
  readonly qrExpiry = computed(() => {
    const at = this.checkIn()?.expiresAt;
    if (!at) return '';
    // 24-hour, like every other clock in the app: "10:24" not "10:24 AM".
    return new Date(at).toLocaleTimeString('en-GB', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
  });

  /** Freeze the code on screen, or put the rotation back in charge. */
  toggleRotation() {
    if (this.qrBusy() || !this.canMark()) return;
    const paused = !this.checkIn()?.isRotationPaused;
    this.qrBusy.set(true);
    this.api.setRotationPaused(this.sessionId(), paused).subscribe({
      next: () => {
        this.qrBusy.set(false);
        this.loadCheckIn();
      },
      error: () => this.qrBusy.set(false),
    });
  }

  /** How much of the current rotation is left, for the ring drawn around the QR. */
  readonly ringProgress = computed(() => {
    const total = this.rotateSeconds();
    if (this.checkIn()?.isRotationPaused) return 1;
    return Math.min(1, Math.max(0, this.secondsLeft() / total));
  });

  toggleQr() {
    this.qrOpen.update((open) => !open);
  }

  /** Open the window, or rotate it — either way the previous code stops working. */
  openCheckIn() {
    if (this.qrBusy() || !this.canMark()) return;
    this.qrBusy.set(true);
    this.api.openCheckIn(this.sessionId()).subscribe({
      next: (state) => {
        this.qrBusy.set(false);
        this.checkIn.set(state);
        this.qrOpen.set(true);
        this.startPolling();
        this.startTicking();
      },
      error: () => this.qrBusy.set(false),
    });
  }

  closeCheckIn() {
    if (this.qrBusy()) return;
    this.qrBusy.set(true);
    this.api.closeCheckIn(this.sessionId()).subscribe({
      next: () => {
        this.qrBusy.set(false);
        this.checkIn.set(null);
        this.stopPolling();
        this.stopTicking();
        this.load(true);
      },
      error: () => this.qrBusy.set(false),
    });
  }

  copyCheckInLink() {
    const url = this.checkIn()?.url;
    if (!url) return;
    void navigator.clipboard?.writeText(url).then(
      () => this.toast.success(this.translate.instant('attendance.qr.copied')),
      () => undefined,
    );
  }

  /** One second at a time, so the number the TA sees is the real time left. */
  private startTicking() {
    this.tick();
    if (this.tickTimer) return;
    this.tickTimer = setInterval(() => this.tick(), 1000);
  }

  private stopTicking() {
    if (this.tickTimer !== null) {
      clearInterval(this.tickTimer);
      this.tickTimer = null;
    }
    this.secondsLeft.set(0);
  }

  private tick() {
    const state = this.checkIn();
    if (!state?.isOpen || !state.rotatesAt) {
      this.secondsLeft.set(0);
      return;
    }

    const left = Math.max(0, Math.ceil((new Date(state.rotatesAt).getTime() - Date.now()) / 1000));
    this.secondsLeft.set(left);

    // At the boundary the code on screen is stale; ask for the current one. The guard keeps a
    // slow response from firing the same request again on the next tick.
    if (left <= 0 && !this.rotating) {
      this.rotating = true;
      this.api.getCheckIn(this.sessionId()).subscribe({
        next: (next) => {
          this.rotating = false;
          this.checkIn.set(next);
          if (!next.isOpen) {
            this.stopPolling();
            this.stopTicking();
          }
        },
        error: () => {
          this.rotating = false;
          this.stopPolling();
          this.stopTicking();
        },
      });
    }
  }

  private rotating = false;

  private startPolling() {
    if (this.pollTimer) return;
    this.pollTimer = setInterval(() => this.refreshCheckIn(), 5000);
  }

  private stopPolling() {
    if (this.pollTimer === null) return;
    clearInterval(this.pollTimer);
    this.pollTimer = null;
  }

  /**
   * Rows confirmed from phones should appear without the TA touching anything — but never
   * while they are mid-edit, where replacing the sheet under them would be a surprise.
   */
  private refreshCheckIn() {
    this.api.getCheckIn(this.sessionId()).subscribe({
      next: (state) => {
        this.checkIn.set(state);
        if (!state.isOpen) {
          this.stopPolling();
          this.stopTicking();
          return;
        }
        if (this.dirtyCount() === 0) this.load(true);
      },
      error: () => this.stopPolling(),
    });
  }

  /** Chip text and tone for a session: the delivery state, not just the schedule. */
  protected readonly stateKey = sessionStateKey;
  protected readonly stateSeverity = sessionStateSeverity;

  protected sessionSeverity(status: SessionStatus) {
    return sessionStatusSeverity(status);
  }

  /** One menu for the three ways out of this sheet. */
  readonly exportItems: MenuItem[] = [
    { label: 'PDF', command: () => this.exportReport('pdf') },
    { label: 'Excel', command: () => this.exportReport('xlsx') },
    { label: 'CSV', command: () => this.exportCsv() },
  ];

  /** Exports the sheet rows the current status filter is showing. */
  exportCsv() {
    const headers = [
      'users.name',
      'users.universityCode',
      'attendance.status',
      'attendance.rate',
      'attendance.excuseReason',
    ].map((key) => this.translate.instant(key));

    this.csv.download(
      'attendance',
      headers,
      this.filteredRows().map((row) => [
        row.name,
        row.universityCode ?? '',
        row.status
          ? this.translate.instant(this.statusKey(row.status))
          : this.translate.instant('attendance.stats.unmarked'),
        row.rate === undefined ? '' : `${row.rate}%`,
        row.excusedReason ?? '',
      ]),
    );
  }

  /**
   * The sheet as a printable PDF or an Excel workbook, rendered by the server so the paper
   * carries the Arabic/RTL layout and the same rows the screen shows.
   */
  exportReport(format: 'pdf' | 'xlsx') {
    this.api.downloadReport(this.sessionId(), format).subscribe({
      next: (res) => {
        const blob = res.body;
        if (!blob) return;
        const named = /filename="?([^";]+)"?/.exec(
          res.headers.get('content-disposition') ?? '',
        )?.[1];
        const url = URL.createObjectURL(blob);
        const anchor = this.doc.createElement('a');
        anchor.href = url;
        anchor.download = named ?? `attendance.${format}`;
        anchor.click();
        URL.revokeObjectURL(url);
      },
      error: () => this.toast.error(this.translate.instant('attendance.reportFailed')),
    });
  }

  private statusKey(status: AttendanceStatus) {
    switch (status) {
      case AttendanceStatus.Present:
        return 'attendance.present';
      case AttendanceStatus.Absent:
        return 'attendance.absent';
      case AttendanceStatus.Late:
        return 'attendance.late';
      case AttendanceStatus.Excused:
        return 'attendance.excused';
      default:
        return 'attendance.absent';
    }
  }
}
