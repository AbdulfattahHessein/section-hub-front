import { Component, input, output, signal } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { HasPermissionDirective } from '../../../../core/auth/has-permission.directive';
import { AppPermissions } from '../../../../core/auth/permissions';
import { DisableWhenArchivedDirective } from '../../../../shared/disable-when-archived/disable-when-archived.directive';
import { Offering } from '../../models/academic.models';
import { TermType } from '../../../../shared/models/academic.enums';

@Component({
  selector: 'app-offering-cards',

  imports: [TranslatePipe, HasPermissionDirective, DisableWhenArchivedDirective],
  templateUrl: './offering-cards.component.html',
})
export class OfferingCardsComponent {
  readonly offerings = input.required<Offering[]>();
  protected readonly P = AppPermissions;
  protected readonly pendingDeleteId = signal<string | null>(null);

  readonly editScore = output<Offering>();
  readonly edit = output<Offering>();
  readonly delete = output<Offering>();

  termTypeKey(t: TermType) {
    return t === TermType.Fall
      ? 'academic.fall'
      : t === TermType.Spring
        ? 'academic.spring'
        : 'academic.summer';
  }

  confirmDelete(row: Offering) {
    if (this.pendingDeleteId() !== row.id) {
      this.pendingDeleteId.set(row.id);
      return;
    }
    this.pendingDeleteId.set(null);
    this.delete.emit(row);
  }
}
