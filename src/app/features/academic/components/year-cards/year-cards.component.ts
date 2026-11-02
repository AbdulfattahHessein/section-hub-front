import { Component, input, output } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { Avatar } from '@openng/optimus-ui/avatar';
import { Tag } from '@openng/optimus-ui/tag';
import { Card } from '@openng/optimus-ui/card';
import { LocalizedDatePipe } from '../../../../shared/pipes/localized-date.pipe';
import { AcademicYear } from '../../models/academic.models';
import { YearActionsMenuComponent } from '../year-actions-menu/year-actions-menu.component';

@Component({
  selector: 'app-year-cards',

  imports: [Card, Avatar, TranslatePipe, Tag, LocalizedDatePipe, YearActionsMenuComponent],
  templateUrl: './year-cards.component.html',
})
export class YearCardsComponent {
  readonly years = input.required<AcademicYear[]>();

  readonly edit = output<AcademicYear>();
  readonly setActive = output<AcademicYear>();
  readonly toggleArchive = output<AcademicYear>();
}
