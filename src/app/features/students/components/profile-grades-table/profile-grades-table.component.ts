import { Component, input } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { TableModule } from '@openng/optimus-ui/table';
import { Tag } from '@openng/optimus-ui/tag';
import { ProfileGradeRow } from '../../models/student-profile.models';

@Component({
  selector: 'app-profile-grades-table',

  imports: [TranslatePipe, TableModule, Tag],
  templateUrl: './profile-grades-table.component.html',
})
export class ProfileGradesTableComponent {
  readonly rows = input.required<ProfileGradeRow[]>();
}
