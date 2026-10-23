import { Component, input, output } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { TableModule } from '@openng/optimus-ui/table';
import { Tag } from '@openng/optimus-ui/tag';
import { HasPermissionDirective } from '../../../../core/auth/has-permission.directive';
import { AppPermissions } from '../../../../core/auth/permissions';
import { PermissionResourcePipe } from '../../../../shared/pipes/permission-resource.pipe';
import { Permission } from '../../models/role.models';

@Component({
  selector: 'app-permission-table',
  imports: [
    TranslatePipe,
    ButtonDirective,
    TableModule,
    Tag,
    HasPermissionDirective,
    PermissionResourcePipe,
  ],
  templateUrl: './permission-table.component.html',
})
export class PermissionTableComponent {
  readonly permissions = input.required<Permission[]>();
  protected readonly P = AppPermissions;

  readonly edit = output<Permission>();
}
