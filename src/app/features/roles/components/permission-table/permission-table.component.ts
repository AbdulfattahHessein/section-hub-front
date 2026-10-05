import { Component, input, output } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { HasPermissionDirective } from '../../../../core/auth/has-permission.directive';
import { AppPermissions } from '../../../../core/auth/permissions';
import { Permission } from '../../models/role.models';

@Component({
  selector: 'app-permission-table',
  standalone: true,
  imports: [TranslatePipe, HasPermissionDirective],
  templateUrl: './permission-table.component.html',
})
export class PermissionTableComponent {
  readonly permissions = input.required<Permission[]>();
  protected readonly P = AppPermissions;

  readonly edit = output<Permission>();
}
