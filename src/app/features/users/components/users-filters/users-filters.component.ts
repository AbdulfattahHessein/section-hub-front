import { Component, input, output } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { Role } from '../../models/user.models';

@Component({
  selector: 'app-users-filters',
  standalone: true,
  imports: [TranslatePipe],
  templateUrl: './users-filters.component.html',
})
export class UsersFiltersComponent {
  readonly search = input<string>('');
  readonly roles = input<Role[]>([]);
  readonly filterRole = input<string>('');
  readonly filterUserType = input<string>('');
  readonly filterActive = input<string>('');

  readonly searchChange = output<string>();
  readonly filterRoleChange = output<string>();
  readonly filterUserTypeChange = output<string>();
  readonly filterActiveChange = output<string>();
}
