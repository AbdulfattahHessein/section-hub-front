import { Component, computed, input, model } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { UserType } from '../../../../core/auth/user-type';
import { SelectComponent } from '../../../../shared/select/select.component';
import { SearchClearDirective } from '../../../../shared/search-clear/search-clear.directive';
import { Role } from '../../models/user.models';
import { ACTIVE_OPTIONS, USER_TYPE_OPTIONS } from '../../utils/user-options';

@Component({
  selector: 'app-users-filters',
  imports: [TranslatePipe, SelectComponent, SearchClearDirective],
  templateUrl: './users-filters.component.html',
})
export class UsersFiltersComponent {
  readonly search = model<string>('');
  readonly roles = input<Role[]>([]);
  readonly filterRole = model<string | null>(null);
  readonly filterUserType = model<UserType | null>(null);
  readonly filterActive = model<boolean | null>(null);
  readonly userTypeOptions = USER_TYPE_OPTIONS;
  readonly activeOptions = ACTIVE_OPTIONS;
  readonly roleOptions = computed(() =>
    this.roles().map((r) => ({ value: r.name, label: r.name })),
  );
}
