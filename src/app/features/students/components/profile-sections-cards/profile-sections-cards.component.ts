import { Component, input } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { Avatar } from '@openng/optimus-ui/avatar';
import { Tag } from '@openng/optimus-ui/tag';
import { Card } from '@openng/optimus-ui/card';
import { ProfileSectionStat } from '../../models/student-profile.models';

@Component({
  selector: 'app-profile-sections-cards',

  imports: [Card, Avatar, TranslatePipe, Tag],
  templateUrl: './profile-sections-cards.component.html',
})
export class ProfileSectionsCardsComponent {
  readonly sections = input.required<ProfileSectionStat[]>();
}
