import { Component, input } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { ProfileSectionStat } from '../../models/student-profile.models';

@Component({
  selector: 'app-profile-sections-cards',
  standalone: true,
  imports: [TranslatePipe],
  templateUrl: './profile-sections-cards.component.html',
})
export class ProfileSectionsCardsComponent {
  readonly sections = input.required<ProfileSectionStat[]>();
}
