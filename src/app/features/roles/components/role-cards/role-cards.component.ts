import { Component, input, output } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { Avatar } from '@openng/optimus-ui/avatar';
import { Card } from '@openng/optimus-ui/card';
import { Role } from '../../models/role.models';
import { RoleActionsMenuComponent } from '../role-actions-menu/role-actions-menu.component';

@Component({
  selector: 'app-role-cards',
  imports: [Card, Avatar, TranslatePipe, RoleActionsMenuComponent],
  templateUrl: './role-cards.component.html',
})
export class RoleCardsComponent {
  readonly roles = input.required<Role[]>();

  readonly permissions = output<Role>();
  readonly edit = output<Role>();
  readonly delete = output<Role>();
}
