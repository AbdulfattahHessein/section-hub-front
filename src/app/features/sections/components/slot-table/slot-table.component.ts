import { Component, computed, inject, input, output, signal } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { AcademicContextService } from '../../../../core/academic/academic-context.service';
import { AppPermissions } from '../../../../core/auth/permissions';
import { ShortTimePipe } from '../../../../shared/pipes/short-time.pipe';
import { WeekdayPipe } from '../../../../shared/pipes/weekday.pipe';
import {
  RowAction,
  RowActionsComponent,
} from '../../../../shared/row-actions/row-actions.component';
import { Slot } from '../../models/section.models';

@Component({
  selector: 'app-slot-table',

  imports: [TranslatePipe, RowActionsComponent, ShortTimePipe, WeekdayPipe],
  templateUrl: './slot-table.component.html',
})
export class SlotTableComponent {
  readonly slots = input.required<Slot[]>();
  protected readonly pendingDeleteId = signal<string | null>(null);
  /** Menu items are disabled while the academic year is archived. */
  private readonly archived = inject(AcademicContextService).isCurrentYearArchived;

  protected readonly actions = computed(() => this.rowActions('common.delete'));
  protected readonly confirmActions = computed(() => this.rowActions('common.confirmYes'));

  readonly edit = output<Slot>();
  readonly delete = output<Slot>();

  private rowActions(deleteLabelKey: string): RowAction[] {
    const disabled = this.archived();
    return [
      {
        value: 'edit',
        labelKey: 'common.edit',
        permission: AppPermissions.slotsUpdate,
        disabled,
      },
      {
        value: 'delete',
        labelKey: deleteLabelKey,
        permission: AppPermissions.slotsDelete,
        danger: true,
        disabled,
      },
    ];
  }

  /** Menu items report their `value`; the menu has already closed itself. */
  protected pick(action: string, row: Slot) {
    switch (action) {
      case 'edit':
        this.edit.emit(row);
        break;
      case 'delete':
        this.confirmDelete(row);
        break;
    }
  }

  confirmDelete(row: Slot) {
    if (this.pendingDeleteId() !== row.id) {
      this.pendingDeleteId.set(row.id);
      return;
    }
    this.pendingDeleteId.set(null);
    this.delete.emit(row);
  }
}
