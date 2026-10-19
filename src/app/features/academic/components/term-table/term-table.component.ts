import { Component, input, output, signal } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { HasPermissionDirective } from '../../../../core/auth/has-permission.directive';
import { AppPermissions } from '../../../../core/auth/permissions';
import { DisableWhenArchivedDirective } from '../../../../shared/disable-when-archived/disable-when-archived.directive';
import { LocalizedDatePipe } from '../../../../shared/pipes/localized-date.pipe';
import { Term } from '../../models/academic.models';
import { TermType } from '../../../../shared/models/academic.enums';

@Component({
  selector: 'app-term-table',

  imports: [TranslatePipe, LocalizedDatePipe, HasPermissionDirective, DisableWhenArchivedDirective],
  templateUrl: './term-table.component.html',
})
export class TermTableComponent {
  readonly terms = input.required<Term[]>();
  protected readonly P = AppPermissions;
  protected readonly pendingDeleteId = signal<string | null>(null);

  readonly edit = output<Term>();
  readonly setCurrent = output<Term>();
  readonly delete = output<Term>();

  termTypeKey(t: TermType) {
    return t === TermType.Fall
      ? 'academic.fall'
      : t === TermType.Spring
        ? 'academic.spring'
        : 'academic.summer';
  }

  confirmDelete(row: Term) {
    if (this.pendingDeleteId() !== row.id) {
      this.pendingDeleteId.set(row.id);
      return;
    }
    this.pendingDeleteId.set(null);
    this.delete.emit(row);
  }
}
