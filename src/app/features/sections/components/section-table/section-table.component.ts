import { Component, input, output, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { HasPermissionDirective } from '../../../../core/auth/has-permission.directive';
import { AppPermissions } from '../../../../core/auth/permissions';
import { RowActionsComponent } from '../../../../shared/row-actions/row-actions.component';
import { DisableWhenArchivedDirective } from '../../../../shared/disable-when-archived/disable-when-archived.directive';
import { ShortTimePipe } from '../../../../shared/pipes/short-time.pipe';
import { TermTypePipe } from '../../../../shared/pipes/term-type.pipe';
import { WeekdayPipe } from '../../../../shared/pipes/weekday.pipe';
import { Section } from '../../models/section.models';

@Component({
  selector: 'app-section-table',

  imports: [
    RouterLink,
    TranslatePipe,
    HasPermissionDirective,
    RowActionsComponent,
    DisableWhenArchivedDirective,
    ShortTimePipe,
    TermTypePipe,
    WeekdayPipe,
  ],
  templateUrl: './section-table.component.html',
})
export class SectionTableComponent {
  readonly sections = input.required<Section[]>();
  readonly openMenuId = input<string | null>(null);
  protected readonly P = AppPermissions;
  protected readonly pendingDeleteId = signal<string | null>(null);

  readonly menuToggled = output<string>();
  readonly edit = output<Section>();
  readonly staff = output<Section>();
  readonly delete = output<Section>();

  confirmDelete(row: Section): void {
    if (this.pendingDeleteId() !== row.id) {
      this.pendingDeleteId.set(row.id);
      return;
    }
    this.pendingDeleteId.set(null);
    this.delete.emit(row);
  }
}
