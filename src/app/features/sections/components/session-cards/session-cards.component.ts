import { Component, computed, input, output, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { HasPermissionDirective } from '../../../../core/auth/has-permission.directive';
import { AppPermissions } from '../../../../core/auth/permissions';
import { DisableWhenArchivedDirective } from '../../../../shared/disable-when-archived/disable-when-archived.directive';
import { LocalizedDatePipe } from '../../../../shared/pipes/localized-date.pipe';
import { SessionStatusBadgeClassPipe } from '../../../../shared/pipes/session-status-class.pipe';
import { SessionStatusPipe } from '../../../../shared/pipes/session-status.pipe';
import { ShortTimePipe } from '../../../../shared/pipes/short-time.pipe';
import { Session } from '../../models/section.models';

@Component({
  selector: 'app-session-cards',

  imports: [
    RouterLink,
    TranslatePipe,
    LocalizedDatePipe,
    HasPermissionDirective,
    DisableWhenArchivedDirective,
    SessionStatusPipe,
    SessionStatusBadgeClassPipe,
    ShortTimePipe,
  ],
  templateUrl: './session-cards.component.html',
})
export class SessionCardsComponent {
  readonly sessions = input.required<Session[]>();
  protected readonly P = AppPermissions;
  protected readonly pendingDeleteId = signal<string | null>(null);

  readonly reschedule = output<Session>();
  readonly substitute = output<Session>();
  readonly makeup = output<Session>();
  readonly delete = output<Session>();

  /** Sessions that may host a makeup: not a makeup themselves, and not already compensated. */
  private readonly compensable = computed(() => {
    const linked = new Set(
      this.sessions()
        .map((s) => s.makeupForSessionId)
        .filter((id): id is string => !!id),
    );
    return new Set(
      this.sessions()
        .filter((s) => !s.makeupForSessionId && !linked.has(s.id))
        .map((s) => s.id),
    );
  });

  protected canMakeup(row: Session) {
    return this.compensable().has(row.id);
  }

  /** The week of the session this makeup stands in for, read from the same list. */
  protected originalWeek(row: Session): number | null {
    if (!row.makeupForSessionId) return null;
    return this.sessions().find((s) => s.id === row.makeupForSessionId)?.weekNumber ?? null;
  }

  confirmDelete(row: Session) {
    if (this.pendingDeleteId() !== row.id) {
      this.pendingDeleteId.set(row.id);
      return;
    }
    this.pendingDeleteId.set(null);
    this.delete.emit(row);
  }
}
