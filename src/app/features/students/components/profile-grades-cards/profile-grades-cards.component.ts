import { Component, input } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { Avatar } from '@openng/optimus-ui/avatar';
import { Tag } from '@openng/optimus-ui/tag';
import { Card } from '@openng/optimus-ui/card';
import { ProfileGradeRow } from '../../models/student-profile.models';

@Component({
  selector: 'app-profile-grades-cards',

  imports: [Card, Avatar, TranslatePipe, Tag],
  templateUrl: './profile-grades-cards.component.html',
})
export class ProfileGradesCardsComponent {
  readonly rows = input.required<ProfileGradeRow[]>();
}
