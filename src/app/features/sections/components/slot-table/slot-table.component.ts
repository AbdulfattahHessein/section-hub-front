import { Component, input, output } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { TableModule } from '@openng/optimus-ui/table';
import { HasPermissionDirective } from '../../../../core/auth/has-permission.directive';
import { AppPermissions } from '../../../../core/auth/permissions';
import { DisableWhenArchivedDirective } from '../../../../shared/disable-when-archived/disable-when-archived.directive';
import { ShortTimePipe } from '../../../../shared/pipes/short-time.pipe';
import { WeekdayPipe } from '../../../../shared/pipes/weekday.pipe';
import { Slot } from '../../models/section.models';

@Component({
  selector: 'app-slot-table',

  imports: [
    TranslatePipe,
    ButtonDirective,
    TableModule,
    HasPermissionDirective,
    DisableWhenArchivedDirective,
    ShortTimePipe,
    WeekdayPipe,
  ],
  templateUrl: './slot-table.component.html',
})
export class SlotTableComponent {
  readonly slots = input.required<Slot[]>();

  protected readonly P = AppPermissions;

  readonly edit = output<Slot>();
  readonly delete = output<Slot>();
}
