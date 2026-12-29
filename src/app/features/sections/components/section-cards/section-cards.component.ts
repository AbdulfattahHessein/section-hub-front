import { Component, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { Avatar } from '@openng/optimus-ui/avatar';
import { Tag } from '@openng/optimus-ui/tag';
import { Card } from '@openng/optimus-ui/card';
import { ShortTimePipe } from '../../../../shared/pipes/short-time.pipe';
import { TermTypePipe } from '../../../../shared/pipes/term-type.pipe';
import { WeekdayPipe } from '../../../../shared/pipes/weekday.pipe';
import { Section } from '../../models/section.models';
import { SectionActionsMenuComponent } from '../section-actions-menu/section-actions-menu.component';

@Component({
  selector: 'app-section-cards',

  imports: [
    Card,
    Avatar,
    RouterLink,
    TranslatePipe,
    Tag,
    ShortTimePipe,
    TermTypePipe,
    WeekdayPipe,
    SectionActionsMenuComponent,
  ],
  templateUrl: './section-cards.component.html',
})
export class SectionCardsComponent {
  readonly sections = input.required<Section[]>();

  readonly edit = output<Section>();
  readonly staff = output<Section>();
  readonly delete = output<Section>();

  /** Seats still free in this section. */
  freeSeats(row: { enrolled: number; maxCapacity: number }): number {
    return Math.max(0, row.maxCapacity - row.enrolled);
  }

  /** How full the section is, as a whole percent. */
  fillPercent(row: { enrolled: number; maxCapacity: number }): number {
    return row.maxCapacity > 0 ? Math.round((row.enrolled / row.maxCapacity) * 100) : 0;
  }
}
