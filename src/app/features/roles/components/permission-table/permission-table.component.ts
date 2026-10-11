import { Component, input, output } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { HasPermissionDirective } from '../../../../core/auth/has-permission.directive';
import { AppPermissions } from '../../../../core/auth/permissions';
import { PermissionResourcePipe } from '../../../../shared/pipes/permission-resource.pipe';
import { Permission } from '../../models/role.models';

@Component({
  selector: 'app-permission-table',

  imports: [TranslatePipe, HasPermissionDirective, PermissionResourcePipe],
  templateUrl: './permission-table.component.html',
})
export class PermissionTableComponent {
  readonly permissions = input.required<Permission[]>();
  protected readonly P = AppPermissions;

  readonly edit = output<Permission>();
}
