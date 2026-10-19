import { Component, computed, inject, input, output, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { AcademicContextService } from '../../../../core/academic/academic-context.service';
import { AppPermissions } from '../../../../core/auth/permissions';
import { ShortTimePipe } from '../../../../shared/pipes/short-time.pipe';
import { WeekdayPipe } from '../../../../shared/pipes/weekday.pipe';
import {
  RowAction,
  RowActionsComponent,
} from '../../../../shared/row-actions/row-actions.component';
import { Section } from '../../models/section.models';

@Component({
  selector: 'app-section-table',

  imports: [RouterLink, TranslatePipe, RowActionsComponent, ShortTimePipe, WeekdayPipe],
  templateUrl: './section-table.component.html',
})
export class SectionTableComponent {
  readonly sections = input.required<Section[]>();
  protected readonly pendingDeleteId = signal<string | null>(null);
  /** Menu items are disabled while the academic year is archived. */
  private readonly archived = inject(AcademicContextService).isCurrentYearArchived;

  protected readonly actions = computed(() => this.rowActions('common.delete'));
  protected readonly confirmActions = computed(() => this.rowActions('common.confirmYes'));

  readonly edit = output<Section>();
  readonly staff = output<Section>();
  readonly delete = output<Section>();

  private rowActions(deleteLabelKey: string): RowAction[] {
    const disabled = this.archived();
    return [
      {
        value: 'edit',
        labelKey: 'common.edit',
        permission: AppPermissions.sectionsUpdate,
        disabled,
      },
      {
        value: 'staff',
        labelKey: 'sections.staff',
        permission: AppPermissions.sectionsUpdate,
        disabled,
      },
      {
        value: 'delete',
        labelKey: deleteLabelKey,
        permission: AppPermissions.sectionsDelete,
        danger: true,
        disabled,
      },
    ];
  }

  /** Menu items report their `value`; the menu has already closed itself. */
  protected pick(action: string, row: Section) {
    switch (action) {
      case 'edit':
        this.edit.emit(row);
        break;
      case 'staff':
        this.staff.emit(row);
        break;
      case 'delete':
        this.confirmDelete(row);
        break;
    }
  }

  confirmDelete(row: Section) {
    if (this.pendingDeleteId() !== row.id) {
      this.pendingDeleteId.set(row.id);
      return;
    }
    this.pendingDeleteId.set(null);
    this.delete.emit(row);
  }
}
