import { Component, input, output } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { Avatar } from '@openng/optimus-ui/avatar';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Card } from '@openng/optimus-ui/card';
import { HasPermissionDirective } from '../../../../core/auth/has-permission.directive';
import { AppPermissions } from '../../../../core/auth/permissions';
import { DisableWhenArchivedDirective } from '../../../../shared/disable-when-archived/disable-when-archived.directive';
import { RosterEntry } from '../../models/section.models';

@Component({
  selector: 'app-roster-cards',

  imports: [
    Card,
    Avatar,
    TranslatePipe,
    ButtonDirective,
    HasPermissionDirective,
    DisableWhenArchivedDirective,
  ],
  templateUrl: './roster-cards.component.html',
})
export class RosterCardsComponent {
  readonly roster = input.required<RosterEntry[]>();

  protected readonly P = AppPermissions;

  readonly unenroll = output<RosterEntry>();
}
