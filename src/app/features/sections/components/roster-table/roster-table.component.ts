import { Component, input, output } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { TableModule } from '@openng/optimus-ui/table';
import { HasPermissionDirective } from '../../../../core/auth/has-permission.directive';
import { AppPermissions } from '../../../../core/auth/permissions';
import { DisableWhenArchivedDirective } from '../../../../shared/disable-when-archived/disable-when-archived.directive';
import { RosterEntry } from '../../models/section.models';

@Component({
  selector: 'app-roster-table',

  imports: [
    TranslatePipe,
    ButtonDirective,
    TableModule,
    HasPermissionDirective,
    DisableWhenArchivedDirective,
  ],
  templateUrl: './roster-table.component.html',
})
export class RosterTableComponent {
  readonly roster = input.required<RosterEntry[]>();

  protected readonly P = AppPermissions;

  readonly unenroll = output<RosterEntry>();
}
