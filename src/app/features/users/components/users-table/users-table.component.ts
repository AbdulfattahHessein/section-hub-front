import { Component, input, output } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { User } from '../../models/user.models';
import { roleKey } from '../../utils/user-display';
import { UserActionsMenuComponent } from '../user-actions-menu/user-actions-menu.component';

@Component({
  selector: 'app-users-table',
  standalone: true,
  imports: [TranslatePipe, UserActionsMenuComponent],
  templateUrl: './users-table.component.html',
  styleUrl: './users-table.component.css',
})
export class UsersTableComponent {
  readonly users = input.required<User[]>();
  readonly enrollableRoles = input<string[]>([]);
  readonly openMenuId = input<string | null>(null);

  readonly menuToggled = output<string>();
  readonly edit = output<User>();
  readonly roles = output<User>();
  readonly password = output<User>();
  readonly toggleActive = output<User>();

  protected readonly roleKey = roleKey;
}
