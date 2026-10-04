import { Component, computed, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { HasPermissionDirective } from '../../../../core/auth/has-permission.directive';
import { AppPermissions } from '../../../../core/auth/permissions';
import { User } from '../../models/user.models';

@Component({
  selector: 'app-user-actions-menu',
  standalone: true,
  imports: [RouterLink, TranslatePipe, HasPermissionDirective],
  templateUrl: './user-actions-menu.component.html',
  styleUrl: './user-actions-menu.component.css',
})
export class UserActionsMenuComponent {
  readonly user = input.required<User>();
  readonly enrollableRoles = input<string[]>([]);
  readonly opened = input<boolean>(false);

  readonly toggled = output<void>();
  readonly edit = output<void>();
  readonly roles = output<void>();
  readonly password = output<void>();
  readonly toggleActive = output<void>();

  protected readonly P = AppPermissions;
  protected readonly isEnrollable = computed(() =>
    this.user().roles.some((r) => this.enrollableRoles().includes(r)),
  );
}
