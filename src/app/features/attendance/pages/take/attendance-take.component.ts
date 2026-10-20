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
import { AttendanceRow } from '../../models/attendance.models';
import { AttendanceStatus } from '../../../../shared/models/attendance.enums';
import { SessionStatus } from '../../../../shared/models/sections.enums';
import { AttendanceService } from '../../services/attendance.service';

@Component({
  selector: 'app-attendance-take',

  imports: [
    RouterLink,
    TranslatePipe,
    DisableWhenArchivedDirective,
    HasPermissionDirective,
    ViewSwitchComponent,
    StatCardComponent,
    AttendanceTableComponent,
    AttendanceCardsComponent,
    GuestModalComponent,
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
  readonly canMark = computed(() => this.auth.has(this.P.attendanceCreate) && !this.cancelled());
  readonly rows = signal<AttendanceRow[]>([]);
  readonly filterStatus = signal<AttendanceStatus | 'unmarked' | null>(null);
  readonly students = signal<LookupPerson[]>([]);
  readonly loading = signal(false);
  readonly savingId = signal<string | null>(null);
  readonly markingAll = signal(false);
  readonly showGuestModal = signal(false);
  readonly guestSaving = signal(false);

  constructor() {
    const id = this.route.snapshot.paramMap.get('sessionId') ?? '';
    this.sessionId.set(id);
    this.sessionsApi.get(id).subscribe({ next: (s) => this.session.set(s) });
    this.lookup
      .people({ userType: UserType.Student })
      .subscribe({ next: (s) => this.students.set(s) });
    this.load();
  }

  get presentCount() {
    return this.counts().present;
  }

  /** Session counters computed locally from rows — update on every marking. */
  readonly counts = computed(() => {
    let present = 0;
    let absent = 0;
    let late = 0;
    let excused = 0;
    for (const r of this.rows()) {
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
    const total = this.rows().length;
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
    if (f === null) return this.rows();
    if (f === 'unmarked') return this.rows().filter((r) => r.status == null);
    return this.rows().filter((r) => r.status === f);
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
      error: (err) => {
        this.loading.set(false);
      },
    });
  }

  onMark(m: AttendanceMark) {
    this.save(m.studentId, m.status, m.reason);
  }

  save(studentId: string, status: AttendanceStatus, reason: string | null) {
    if (this.cancelled()) return;
    this.savingId.set(studentId);
    this.api.mark(this.sessionId(), studentId, status, reason).subscribe({
      next: () => {
        this.rows.update((rows) =>
          rows.map((r) =>
            r.studentId === studentId ? { ...r, status, excusedReason: reason } : r,
          ),
        );
        this.savingId.set(null);
      },
      error: (err) => {
        this.savingId.set(null);
      },
    });
  }

  markAll() {
    if (this.cancelled()) return;
    this.markingAll.set(true);
    this.api.markAllPresent(this.sessionId()).subscribe({
      next: (markedCount) => {
        this.markingAll.set(false);
        // It only records the students who had no record yet, so the count is
        // the answer to "what did that button just do?" — including zero.
        this.toast.success(
          markedCount > 0
            ? this.translate.instant('attendance.markedAll', { count: markedCount })
            : this.translate.instant('attendance.markedNone'),
        );
        this.load();
      },
      error: (err) => {
        this.markingAll.set(false);
      },
    });
  }

  openGuest() {
    if (this.cancelled()) return;
    this.showGuestModal.set(true);
  }

  submitGuest(studentId: string) {
    if (this.guestSaving() || this.cancelled()) return;
    this.guestSaving.set(true);
    this.api.mark(this.sessionId(), studentId, AttendanceStatus.Present, null).subscribe({
      next: () => {
        this.guestSaving.set(false);
        this.showGuestModal.set(false);
        this.load();
      },
      error: (err) => {
        this.guestSaving.set(false);
      },
    });
  }
}
