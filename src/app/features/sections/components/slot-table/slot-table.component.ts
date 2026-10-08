import { Component, input, output, signal } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { HasPermissionDirective } from '../../../../core/auth/has-permission.directive';
import { AppPermissions } from '../../../../core/auth/permissions';
import { RowActionsComponent } from '../../../../shared/row-actions/row-actions.component';
import { DisableWhenArchivedDirective } from '../../../../shared/disable-when-archived/disable-when-archived.directive';
import { ShortTimePipe } from '../../../../shared/pipes/short-time.pipe';
import { WeekdayPipe } from '../../../../shared/pipes/weekday.pipe';
import { Slot } from '../../models/section.models';

@Component({
  selector: 'app-slot-table',

  imports: [
    TranslatePipe,
    HasPermissionDirective,
    RowActionsComponent,
    DisableWhenArchivedDirective,
    ShortTimePipe,
    WeekdayPipe,
  ],
  templateUrl: './slot-table.component.html',
})
export class SlotTableComponent {
  readonly slots = input.required<Slot[]>();
  readonly openMenuId = input<string | null>(null);
  protected readonly P = AppPermissions;
  protected readonly pendingDeleteId = signal<string | null>(null);

  readonly menuToggled = output<string>();
  readonly edit = output<Slot>();
  readonly delete = output<Slot>();

  confirmDelete(row: Slot): void {
    if (this.pendingDeleteId() !== row.id) {
      this.pendingDeleteId.set(row.id);
      return;
    }
    this.pendingDeleteId.set(null);
    this.delete.emit(row);
  }
}
