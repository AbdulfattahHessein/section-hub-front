import { Component, input, output, signal } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { HasPermissionDirective } from '../../../../core/auth/has-permission.directive';
import { AppPermissions } from '../../../../core/auth/permissions';
import { DisableWhenArchivedDirective } from '../../../../shared/disable-when-archived/disable-when-archived.directive';
import { RosterEntry } from '../../models/section.models';

@Component({
  selector: 'app-roster-table',
  standalone: true,
  imports: [TranslatePipe, HasPermissionDirective, DisableWhenArchivedDirective],
  templateUrl: './roster-table.component.html',
})
export class RosterTableComponent {
  readonly roster = input.required<RosterEntry[]>();
  protected readonly P = AppPermissions;
  protected readonly pendingUnenrollId = signal<string | null>(null);

  readonly unenroll = output<RosterEntry>();

  confirmUnenroll(row: RosterEntry): void {
    if (this.pendingUnenrollId() !== row.studentId) {
      this.pendingUnenrollId.set(row.studentId);
      return;
    }
    this.pendingUnenrollId.set(null);
    this.unenroll.emit(row);
  }
}
