import { Component, input } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { ProfileGradeRow } from '../../models/student-profile.models';

@Component({
  selector: 'app-profile-grades-table',

  imports: [TranslatePipe],
  templateUrl: './profile-grades-table.component.html',
})
export class ProfileGradesTableComponent {
  readonly rows = input.required<ProfileGradeRow[]>();
}
