import { Component, input, output } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { TableModule } from '@openng/optimus-ui/table';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Tag } from '@openng/optimus-ui/tag';
import { LocalizedDatePipe } from '../../../../shared/pipes/localized-date.pipe';
import { TermType } from '../../../../shared/models/academic.enums';
import { Term } from '../../models/academic.models';
import { TermActionsMenuComponent } from '../term-actions-menu/term-actions-menu.component';

@Component({
  selector: 'app-term-table',

  imports: [
    ButtonDirective,TranslatePipe, TableModule, Tag, LocalizedDatePipe, TermActionsMenuComponent],
  templateUrl: './term-table.component.html',
})
export class TermTableComponent {
  readonly terms = input.required<Term[]>();

  readonly edit = output<Term>();
  readonly setCurrent = output<Term>();
  readonly weeks = output<Term>();
  readonly delete = output<Term>();

  termTypeKey(t: TermType) {
    return t === TermType.Fall
      ? 'academic.fall'
      : t === TermType.Spring
        ? 'academic.spring'
        : 'academic.summer';
  }
}
