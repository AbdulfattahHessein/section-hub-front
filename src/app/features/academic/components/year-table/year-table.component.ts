import { Component, input, output } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { LocalizedDatePipe } from '../../../../shared/pipes/localized-date.pipe';
import { HasPermissionDirective } from '../../../../core/auth/has-permission.directive';
import { AppPermissions } from '../../../../core/auth/permissions';
import { AcademicYear } from '../../models/academic.models';

@Component({
  selector: 'app-year-table',
  standalone: true,
  imports: [TranslatePipe, LocalizedDatePipe, HasPermissionDirective],
  templateUrl: './year-table.component.html',
})
export class YearTableComponent {
  readonly years = input.required<AcademicYear[]>();
  protected readonly P = AppPermissions;

  readonly edit = output<AcademicYear>();
  readonly setActive = output<AcademicYear>();
  readonly toggleArchive = output<AcademicYear>();
}
