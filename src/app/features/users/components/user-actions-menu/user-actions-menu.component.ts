import { Component, computed, inject, input, output } from '@angular/core';
import { Router } from '@angular/router';
import { AppPermissions } from '../../../../core/auth/permissions';
import { UserType } from '../../../../core/auth/user-type';
import {
  RowAction,
  RowActionsComponent,
} from '../../../../shared/row-actions/row-actions.component';
import { User } from '../../models/user.models';

@Component({
  selector: 'app-user-actions-menu',

  imports: [RowActionsComponent],
  templateUrl: './user-actions-menu.component.html',
})
export class UserActionsMenuComponent {
  private readonly router = inject(Router);
  readonly user = input.required<User>();

  readonly edit = output<void>();
  readonly roles = output<void>();
  readonly password = output<void>();
  readonly toggleActive = output<void>();

  protected readonly actions = computed<RowAction[]>(() => {
    const user = this.user();
    const actions: RowAction[] = [];
    if (user.userType === UserType.Student) {
      actions.push({
        value: 'profile',
        labelKey: 'profile.title',
        permission: AppPermissions.studentProfilesView,
      });
    }
    actions.push(
      { value: 'edit', labelKey: 'common.edit', permission: AppPermissions.usersUpdate },
      { value: 'roles', labelKey: 'users.manageRoles', permission: AppPermissions.usersUpdate },
      {
        value: 'password',
        labelKey: 'users.resetPassword',
        permission: AppPermissions.usersUpdate,
      },
      {
        value: 'toggleActive',
        labelKey: user.isActive ? 'users.deactivate' : 'users.activate',
        permission: AppPermissions.usersUpdate,
        danger: true,
      },
    );
    return actions;
  });

  /** Menu items report their `value`; the menu has already closed itself. */
  protected pick(action: string) {
    switch (action) {
      case 'profile':
        void this.router.navigate(['/students', this.user().id, 'profile']);
        break;
      case 'edit':
        this.edit.emit();
        break;
      case 'roles':
        this.roles.emit();
        break;
      case 'password':
        this.password.emit();
        break;
      case 'toggleActive':
        this.toggleActive.emit();
        break;
    }
  }
}
