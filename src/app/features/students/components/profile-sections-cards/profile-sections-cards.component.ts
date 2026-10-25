import { Component, input } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { Tag } from '@openng/optimus-ui/tag';
import { ProfileSectionStat } from '../../models/student-profile.models';

@Component({
  selector: 'app-profile-sections-cards',

  imports: [TranslatePipe, Tag],
  templateUrl: './profile-sections-cards.component.html',
})
export class ProfileSectionsCardsComponent {
  readonly sections = input.required<ProfileSectionStat[]>();
}
