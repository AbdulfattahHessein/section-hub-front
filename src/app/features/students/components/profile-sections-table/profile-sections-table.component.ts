import { Component, input } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { ProfileSectionStat } from '../../models/student-profile.models';

@Component({
  selector: 'app-profile-sections-table',
  standalone: true,
  imports: [TranslatePipe],
  templateUrl: './profile-sections-table.component.html',
})
export class ProfileSectionsTableComponent {
  readonly sections = input.required<ProfileSectionStat[]>();
}
