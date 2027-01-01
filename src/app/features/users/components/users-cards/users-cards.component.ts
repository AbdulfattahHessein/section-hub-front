import { Component, input, output } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { Avatar } from '@openng/optimus-ui/avatar';
import { Tag } from '@openng/optimus-ui/tag';
import { Card } from '@openng/optimus-ui/card';
import { userInitial } from '../../../../shared/utils/user-display';
import { User } from '../../models/user.models';
import { UserActionsMenuComponent } from '../user-actions-menu/user-actions-menu.component';

@Component({
  selector: 'app-users-cards',
  imports: [Card, Avatar, TranslatePipe, Tag, UserActionsMenuComponent],
  templateUrl: './users-cards.component.html',
})
export class UsersCardsComponent {
  readonly users = input.required<User[]>();

  readonly edit = output<User>();
  readonly roles = output<User>();
  readonly password = output<User>();
  readonly toggleActive = output<User>();
  readonly remove = output<User>();

  protected readonly userInitial = userInitial;
}
