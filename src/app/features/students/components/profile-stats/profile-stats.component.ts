import { Component, input } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { ProfileStats } from '../../models/student-profile.models';

@Component({
  selector: 'app-profile-stats',
  standalone: true,
  imports: [TranslatePipe],
  templateUrl: './profile-stats.component.html',
})
export class ProfileStatsComponent {
  readonly stats = input.required<ProfileStats>();
}
