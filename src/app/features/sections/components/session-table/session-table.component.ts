import { Component, computed, inject, input, output, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { AcademicContextService } from '../../../../core/academic/academic-context.service';
import { HasPermissionDirective } from '../../../../core/auth/has-permission.directive';
import { AppPermissions } from '../../../../core/auth/permissions';
import { LocalizedDatePipe } from '../../../../shared/pipes/localized-date.pipe';
import { SessionStatusBadgeClassPipe } from '../../../../shared/pipes/session-status-class.pipe';
import { SessionStatusPipe } from '../../../../shared/pipes/session-status.pipe';
import { ShortTimePipe } from '../../../../shared/pipes/short-time.pipe';
import {
  RowAction,
  RowActionsComponent,
} from '../../../../shared/row-actions/row-actions.component';
import { Session } from '../../models/section.models';

@Component({
  selector: 'app-session-table',

  imports: [
    RouterLink,
    TranslatePipe,
    LocalizedDatePipe,
    HasPermissionDirective,
    RowActionsComponent,
    SessionStatusPipe,
    SessionStatusBadgeClassPipe,
    ShortTimePipe,
  ],
  templateUrl: './session-table.component.html',
})
export class SessionTableComponent {
  readonly sessions = input.required<Session[]>();
  protected readonly P = AppPermissions;
  protected readonly pendingDeleteId = signal<string | null>(null);
  /** Menu items are disabled while the academic year is archived. */
  private readonly archived = inject(AcademicContextService).isCurrentYearArchived;

  protected readonly actions = computed(() => this.rowActions('common.delete'));
  protected readonly confirmActions = computed(() => this.rowActions('common.confirmYes'));

  readonly reschedule = output<Session>();
  readonly substitute = output<Session>();
  readonly delete = output<Session>();

  private rowActions(deleteLabelKey: string): RowAction[] {
    const disabled = this.archived();
    return [
      {
        value: 'reschedule',
        labelKey: 'sections.reschedule',
        permission: AppPermissions.sessionsUpdate,
        disabled,
      },
      {
        value: 'substitute',
        labelKey: 'sections.substitute',
        permission: AppPermissions.sessionsUpdate,
        disabled,
      },
      {
        value: 'delete',
        labelKey: deleteLabelKey,
        permission: AppPermissions.sessionsDelete,
        danger: true,
        disabled,
      },
    ];
  }

  /** Menu items report their `value`; the menu has already closed itself. */
  protected pick(action: string, row: Session) {
    switch (action) {
      case 'reschedule':
        this.reschedule.emit(row);
        break;
      case 'substitute':
        this.substitute.emit(row);
        break;
      case 'delete':
        this.confirmDelete(row);
        break;
    }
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
