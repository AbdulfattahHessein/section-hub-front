import { Component, input, output } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { Avatar } from '@openng/optimus-ui/avatar';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Card } from '@openng/optimus-ui/card';
import { HasPermissionDirective } from '../../../../core/auth/has-permission.directive';
import { AppPermissions } from '../../../../core/auth/permissions';
import { DisableWhenArchivedDirective } from '../../../../shared/disable-when-archived/disable-when-archived.directive';
import { ShortTimePipe } from '../../../../shared/pipes/short-time.pipe';
import { WeekdayPipe } from '../../../../shared/pipes/weekday.pipe';
import { Slot } from '../../models/section.models';

@Component({
  selector: 'app-slot-cards',

  imports: [
    Card,
    Avatar,
    TranslatePipe,
    ButtonDirective,
    HasPermissionDirective,
    DisableWhenArchivedDirective,
    ShortTimePipe,
    WeekdayPipe,
  ],
  templateUrl: './slot-cards.component.html',
})
export class SlotCardsComponent {
  readonly slots = input.required<Slot[]>();

  protected readonly P = AppPermissions;

  readonly edit = output<Slot>();
  readonly delete = output<Slot>();
}
