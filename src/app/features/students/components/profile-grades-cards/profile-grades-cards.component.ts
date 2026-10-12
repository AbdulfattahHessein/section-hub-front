import { Component, input } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { ProfileGradeRow } from '../../models/student-profile.models';

@Component({
  selector: 'app-profile-grades-cards',

  imports: [TranslatePipe],
  templateUrl: './profile-grades-cards.component.html',
})
export class ProfileGradesCardsComponent {
  readonly rows = input.required<ProfileGradeRow[]>();
}
