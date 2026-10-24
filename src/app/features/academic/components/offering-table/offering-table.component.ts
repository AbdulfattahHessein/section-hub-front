import { Component, input, output } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { TableModule } from '@openng/optimus-ui/table';
import { Tag } from '@openng/optimus-ui/tag';
import { TermType } from '../../../../shared/models/academic.enums';
import { Offering } from '../../models/academic.models';
import { OfferingActionsMenuComponent } from '../offering-actions-menu/offering-actions-menu.component';

@Component({
  selector: 'app-offering-table',

  imports: [TranslatePipe, TableModule, Tag, OfferingActionsMenuComponent],
  templateUrl: './offering-table.component.html',
})
export class OfferingTableComponent {
  readonly offerings = input.required<Offering[]>();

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
}
