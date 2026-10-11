import { Component, computed, inject, input, output, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { AuthStore } from '../../../../core/auth/auth.store';
import { HasPermissionDirective } from '../../../../core/auth/has-permission.directive';
import { AppPermissions } from '../../../../core/auth/permissions';
import { DisableWhenArchivedDirective } from '../../../../shared/disable-when-archived/disable-when-archived.directive';
import { LocalizedDatePipe } from '../../../../shared/pipes/localized-date.pipe';
import { SessionStatusBadgeClassPipe } from '../../../../shared/pipes/session-status-class.pipe';
import { SessionStatusPipe } from '../../../../shared/pipes/session-status.pipe';
import { ShortTimePipe } from '../../../../shared/pipes/short-time.pipe';
import { RowActionsComponent } from '../../../../shared/row-actions/row-actions.component';
import { Session } from '../../models/section.models';

@Component({
  selector: 'app-session-table',

  imports: [
    RouterLink,
    TranslatePipe,
    LocalizedDatePipe,
    HasPermissionDirective,
    RowActionsComponent,
    DisableWhenArchivedDirective,
    SessionStatusPipe,
    SessionStatusBadgeClassPipe,
    ShortTimePipe,
  ],
  templateUrl: './session-table.component.html',
})
export class SessionTableComponent {
  private readonly auth = inject(AuthStore);
  readonly sessions = input.required<Session[]>();
  readonly openMenuId = input<string | null>(null);
  protected readonly P = AppPermissions;
  protected readonly pendingDeleteId = signal<string | null>(null);

  /** Hide the trigger when no menu item would be visible (existing permissions only). */
  protected readonly menuVisible = computed(
    () =>
      this.auth.has(AppPermissions.sessionsUpdate) ||
      this.auth.has(AppPermissions.sessionsDelete),
  );

  readonly menuToggled = output<string>();
  readonly reschedule = output<Session>();
  readonly substitute = output<Session>();
  readonly delete = output<Session>();

  confirmDelete(row: Session) {
    if (this.pendingDeleteId() !== row.id) {
      this.pendingDeleteId.set(row.id);
      return;
    }
    this.pendingDeleteId.set(null);
    this.delete.emit(row);
  }
}
