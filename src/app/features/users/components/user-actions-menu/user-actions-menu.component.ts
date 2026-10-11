import { Component, computed, inject, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { AuthStore } from '../../../../core/auth/auth.store';
import { HasPermissionDirective } from '../../../../core/auth/has-permission.directive';
import { AppPermissions } from '../../../../core/auth/permissions';
import { UserType } from '../../../../core/auth/user-type';
import { RowActionsComponent } from '../../../../shared/row-actions/row-actions.component';
import { User } from '../../models/user.models';

@Component({
  selector: 'app-user-actions-menu',

  imports: [RouterLink, TranslatePipe, HasPermissionDirective, RowActionsComponent],
  templateUrl: './user-actions-menu.component.html',
})
export class UserActionsMenuComponent {
  private readonly auth = inject(AuthStore);
  readonly user = input.required<User>();
  readonly opened = input<boolean>(false);

  readonly toggled = output<void>();
  readonly edit = output<void>();
  readonly roles = output<void>();
  readonly password = output<void>();
  readonly toggleActive = output<void>();

  protected readonly P = AppPermissions;
  protected readonly isEnrollable = computed(() => this.user().userType === UserType.Student);

  /** Hide the trigger when no menu item would be visible (existing permissions only). */
  protected readonly menuVisible = computed(
    () =>
      this.auth.has(AppPermissions.usersUpdate) ||
      (this.isEnrollable() && this.auth.has(AppPermissions.studentProfilesView)),
  );
}
