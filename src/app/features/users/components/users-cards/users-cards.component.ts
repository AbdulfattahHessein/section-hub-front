import { Component, input, output } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { User } from '../../models/user.models';
import { roleKey, userInitial } from '../../utils/user-display';
import { UserActionsMenuComponent } from '../user-actions-menu/user-actions-menu.component';

@Component({
  selector: 'app-users-cards',
  standalone: true,
  imports: [TranslatePipe, UserActionsMenuComponent],
  templateUrl: './users-cards.component.html',
  styleUrl: './users-cards.component.css',
})
export class UsersCardsComponent {
  readonly users = input.required<User[]>();
  readonly enrollableRoles = input<string[]>([]);
  readonly openMenuId = input<string | null>(null);

  readonly menuToggled = output<string>();
  readonly edit = output<User>();
  readonly roles = output<User>();
  readonly password = output<User>();
  readonly toggleActive = output<User>();

  protected readonly roleKey = roleKey;
  protected readonly userInitial = userInitial;
}
