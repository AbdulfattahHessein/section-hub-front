import { Component, input, output, signal } from '@angular/core';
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
  standalone: true,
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
  readonly delete = output<Session>();

  confirmDelete(row: Session): void {
    if (this.pendingDeleteId() !== row.id) {
      this.pendingDeleteId.set(row.id);
      return;
    }
    this.pendingDeleteId.set(null);
    this.delete.emit(row);
  }
}
