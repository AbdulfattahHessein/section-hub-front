import { Component, input } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { TableModule } from '@openng/optimus-ui/table';
import { Tag } from '@openng/optimus-ui/tag';
import { ProfileSectionStat } from '../../models/student-profile.models';

@Component({
  selector: 'app-profile-sections-table',

  imports: [TranslatePipe, TableModule, Tag],
  templateUrl: './profile-sections-table.component.html',
})
export class ProfileSectionsTableComponent {
  readonly sections = input.required<ProfileSectionStat[]>();
}
