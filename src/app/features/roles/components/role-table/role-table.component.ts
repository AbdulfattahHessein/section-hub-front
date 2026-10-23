import { Component, input, output } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { TableModule } from '@openng/optimus-ui/table';
import { Tag } from '@openng/optimus-ui/tag';
import { Role } from '../../models/role.models';
import { RoleActionsMenuComponent } from '../role-actions-menu/role-actions-menu.component';

@Component({
  selector: 'app-role-table',
  imports: [TranslatePipe, TableModule, Tag, RoleActionsMenuComponent],
  templateUrl: './role-table.component.html',
})
export class RoleTableComponent {
  readonly roles = input.required<Role[]>();

  readonly permissions = output<Role>();
  readonly edit = output<Role>();
  readonly delete = output<Role>();
}
