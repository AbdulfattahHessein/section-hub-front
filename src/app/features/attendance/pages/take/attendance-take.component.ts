import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { ViewSwitchComponent } from '../../../../shared/view-switch/view-switch.component';
import { DisableWhenArchivedDirective } from '../../../../shared/disable-when-archived/disable-when-archived.directive';
import { AuthStore } from '../../../../core/auth/auth.store';
import { HasPermissionDirective } from '../../../../core/auth/has-permission.directive';
import { AppPermissions } from '../../../../core/auth/permissions';
import {
  LookupService,
  PersonOption as LookupPerson,
} from '../../../../core/lookup/lookup.service';
import { UserType } from '../../../../core/auth/user-type';
import { extractApiErrorMessage } from '../../../../core/api/api-error';
import { Session } from '../../../sections/models/section.models';
import { SessionsService } from '../../../sections/services/sessions.service';
import { AttendanceRow, AttendanceStatus } from '../../models/attendance.models';
import { AttendanceService } from '../../services/attendance.service';
import {
  AttendanceTableComponent,
  AttendanceMark,
} from '../../components/attendance-table/attendance-table.component';
import { AttendanceCardsComponent } from '../../components/attendance-cards/attendance-cards.component';
import { GuestModalComponent } from '../../components/guest-modal/guest-modal.component';

@Component({
  selector: 'app-attendance-take',
  standalone: true,
  imports: [
    RouterLink,
    TranslatePipe,
    DisableWhenArchivedDirective,
    HasPermissionDirective,
    ViewSwitchComponent,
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
  readonly auth = inject(AuthStore);
  readonly view = signal<'auto' | 'table' | 'cards'>('auto');
  readonly P = AppPermissions;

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

  get presentCount(): number {
    return this.rows().filter((r) => r.status === AttendanceStatus.Present).length;
  }

  load(): void {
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

  onMark(m: AttendanceMark): void {
    this.save(m.studentId, m.status, m.reason);
  }

  save(studentId: string, status: AttendanceStatus, reason: string | null): void {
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

  markAll(): void {
    this.markingAll.set(true);
    this.api.markAllPresent(this.sessionId()).subscribe({
      next: () => {
        this.markingAll.set(false);
        this.load();
      },
      error: (err) => {
        this.markingAll.set(false);
      },
    });
  }

  openGuest(): void {
    this.showGuestModal.set(true);
  }

  submitGuest(studentId: string): void {
    if (this.guestSaving()) return;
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
