import { Component, input, output, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { LocalizedDatePipe } from '../../../../shared/pipes/localized-date.pipe';
import { RowActionsComponent } from '../../../../shared/row-actions/row-actions.component';
import { DisableWhenArchivedDirective } from '../../../../shared/disable-when-archived/disable-when-archived.directive';
import { HasPermissionDirective } from '../../../../core/auth/has-permission.directive';
import { AppPermissions } from '../../../../core/auth/permissions';
import { Session, SessionStatus } from '../../models/section.models';

@Component({
  selector: 'app-session-table',
  standalone: true,
  imports: [RouterLink, TranslatePipe, LocalizedDatePipe, HasPermissionDirective, RowActionsComponent, DisableWhenArchivedDirective],
  templateUrl: './session-table.component.html',
})
export class SessionTableComponent {
  readonly sessions = input.required<Session[]>();
  readonly openMenuId = input<string | null>(null);
  protected readonly P = AppPermissions;
  protected readonly pendingDeleteId = signal<string | null>(null);

  readonly menuToggled = output<string>();
  readonly reschedule = output<Session>();
  readonly substitute = output<Session>();
  readonly delete = output<Session>();

  statusKey(s: SessionStatus): string {
    switch (s) {
      case SessionStatus.Scheduled:
        return 'sections.scheduled';
      case SessionStatus.Rescheduled:
        return 'sections.rescheduled';
      case SessionStatus.Cancelled:
        return 'sections.cancelled';
      case SessionStatus.Makeup:
        return 'sections.makeup';
      case SessionStatus.Completed:
        return 'sections.completed';
    }
  }

  statusBadge(s: SessionStatus): string {
    switch (s) {
      case SessionStatus.Scheduled:
        return 'badge-soft badge-primary';
      case SessionStatus.Rescheduled:
        return 'badge-soft badge-warning';
      case SessionStatus.Cancelled:
        return 'badge-soft badge-error';
      case SessionStatus.Makeup:
        return 'badge-soft badge-warning';
      case SessionStatus.Completed:
        return 'badge-soft badge-success';
    }
  }

  shortTime(t: string): string {
    return t.slice(0, 5);
  }

  confirmDelete(row: Session): void {
    if (this.pendingDeleteId() !== row.id) {
      this.pendingDeleteId.set(row.id);
      return;
    }
    this.pendingDeleteId.set(null);
    this.delete.emit(row);
  }
}
