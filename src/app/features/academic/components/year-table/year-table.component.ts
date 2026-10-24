import { Component, input, output } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { TableModule } from '@openng/optimus-ui/table';
import { Tag } from '@openng/optimus-ui/tag';
import { LocalizedDatePipe } from '../../../../shared/pipes/localized-date.pipe';
import { AcademicYear } from '../../models/academic.models';
import { YearActionsMenuComponent } from '../year-actions-menu/year-actions-menu.component';

@Component({
  selector: 'app-year-table',

  imports: [TranslatePipe, TableModule, Tag, LocalizedDatePipe, YearActionsMenuComponent],
  templateUrl: './year-table.component.html',
})
export class YearTableComponent {
  readonly years = input.required<AcademicYear[]>();

  readonly edit = output<AcademicYear>();
  readonly setActive = output<AcademicYear>();
  readonly toggleArchive = output<AcademicYear>();
}
