import { Component, input, output } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { Avatar } from '@openng/optimus-ui/avatar';
import { Tag } from '@openng/optimus-ui/tag';
import { Card } from '@openng/optimus-ui/card';
import { TermType } from '../../../../shared/models/academic.enums';
import { Offering } from '../../models/academic.models';
import { OfferingActionsMenuComponent } from '../offering-actions-menu/offering-actions-menu.component';

@Component({
  selector: 'app-offering-cards',

  imports: [Card, Avatar, TranslatePipe, Tag, OfferingActionsMenuComponent],
  templateUrl: './offering-cards.component.html',
})
export class OfferingCardsComponent {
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
