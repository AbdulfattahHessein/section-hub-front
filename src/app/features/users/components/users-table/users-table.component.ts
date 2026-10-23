import { Component, input, output } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { TableModule } from '@openng/optimus-ui/table';
import { Tag } from '@openng/optimus-ui/tag';
import { User } from '../../models/user.models';
import { UserActionsMenuComponent } from '../user-actions-menu/user-actions-menu.component';

@Component({
  selector: 'app-users-table',
  imports: [TranslatePipe, TableModule, Tag, UserActionsMenuComponent],
  templateUrl: './users-table.component.html',
})
export class UsersTableComponent {
  readonly users = input.required<User[]>();
  readonly loading = input(false);

  readonly edit = output<User>();
  readonly roles = output<User>();
  readonly password = output<User>();
  readonly toggleActive = output<User>();
}
