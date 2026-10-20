import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { HotToastService } from '@ngxpert/hot-toast';
import { AuthStore } from '../../../../core/auth/auth.store';
import { HasPermissionDirective } from '../../../../core/auth/has-permission.directive';
import { AppPermissions } from '../../../../core/auth/permissions';
import { UserType } from '../../../../core/auth/user-type';
import {
  PersonOption as LookupPerson,
  LookupService,
} from '../../../../core/lookup/lookup.service';
import { DisableWhenArchivedDirective } from '../../../../shared/disable-when-archived/disable-when-archived.directive';
import { StatCardComponent } from '../../../../shared/stat-card/stat-card.component';
import { ViewSwitchComponent } from '../../../../shared/view-switch/view-switch.component';
import { Session } from '../../../sections/models/section.models';
import { SessionsService } from '../../../sections/services/sessions.service';
import { AttendanceCardsComponent } from '../../components/attendance-cards/attendance-cards.component';
import {
  AttendanceMark,
  AttendanceTableComponent,
} from '../../components/attendance-table/attendance-table.component';
import { GuestModalComponent } from '../../components/guest-modal/guest-modal.component';
import {
  SignOffMode,
  SignOffModalComponent,
} from '../../components/sign-off-modal/sign-off-modal.component';
import { AttendanceRow } from '../../models/attendance.models';
import { AttendanceStatus } from '../../../../shared/models/attendance.enums';
import { SessionStatus } from '../../../../shared/models/sections.enums';
import { AttendanceService } from '../../services/attendance.service';

/** One row the TA has edited but not saved yet. */
interface PendingMark {
  status: AttendanceStatus;
  reason: string | null;
}

@Component({
  selector: 'app-attendance-take',
  host: { '(window:beforeunload)': 'onBeforeUnload($event)' },
  imports: [
    RouterLink,
    DatePipe,
    TranslatePipe,
    DisableWhenArchivedDirective,
    HasPermissionDirective,
    ViewSwitchComponent,
    StatCardComponent,
    AttendanceTableComponent,
    AttendanceCardsComponent,
    GuestModalComponent,
    SignOffModalComponent,
  ],
  templateUrl: './attendance-take.component.html',
})
export class AttendanceTakeComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly api = inject(AttendanceService);
  private readonly sessionsApi = inject(SessionsService);
  private readonly lookup = inject(LookupService);
  private readonly translate = inject(TranslateService);
  private readonly toast = inject(HotToastService);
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
    return c.total > 0 && c.unmarked < c.total;
  });
  readonly rows = signal<AttendanceRow[]>([]);
  readonly filterStatus = signal<AttendanceStatus | 'unmarked' | null>(null);
  readonly students = signal<LookupPerson[]>([]);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly showGuestModal = signal(false);
  readonly guestSaving = signal(false);
  readonly signOffMode = signal<SignOffMode | null>(null);
  readonly signOffSaving = signal(false);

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

  constructor() {
    const id = this.route.snapshot.paramMap.get('sessionId') ?? '';
    this.sessionId.set(id);
    this.loadSession();
    this.lookup
      .people({ userType: UserType.Student })
      .subscribe({ next: (s) => this.students.set(s) });
    this.load();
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

  /** Rows shown follow the card filter — counters always cover everything. */
  readonly filteredRows = computed(() => {
    const f = this.filterStatus();
    if (f === null) return this.sheet();
    if (f === 'unmarked') return this.sheet().filter((r) => r.status == null);
    return this.sheet().filter((r) => r.status === f);
  });

  /** Clicking a card toggles its filter. */
  toggleStatusFilter(status: AttendanceStatus | 'unmarked') {
    this.filterStatus.update((v) => (v === status ? null : status));
  }

  load() {
    const id = this.sessionId();
    if (!id) return;
    this.loading.set(true);
    this.api.getSession(id).subscribe({
      next: (rows) => {
        this.rows.set(rows);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
      },
    });
  }

  /** The sign-off lives on the session, not on a roster row, so it is re-read after every move. */
  loadSession() {
    const id = this.sessionId();
    if (!id) return;
    this.sessionsApi.get(id).subscribe({ next: (s) => this.session.set(s) });
  }

  onMark(m: AttendanceMark) {
    this.stage(m);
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
    this.showGuestModal.set(true);
  }

  submitGuest(studentId: string) {
    if (this.guestSaving() || this.cancelled() || this.closed()) return;
    this.guestSaving.set(true);
    this.api.mark(this.sessionId(), studentId, AttendanceStatus.Present, null).subscribe({
      next: () => {
        this.guestSaving.set(false);
        this.showGuestModal.set(false);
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
        this.loadSession();
        this.load();
      },
      error: () => {
        this.signOffSaving.set(false);
      },
    });
  }
}
