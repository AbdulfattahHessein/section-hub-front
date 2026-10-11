import { Component, input, output } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { HasPermissionDirective } from '../../../../core/auth/has-permission.directive';
import { AppPermissions } from '../../../../core/auth/permissions';
import { PermissionResourcePipe } from '../../../../shared/pipes/permission-resource.pipe';
import { Permission } from '../../models/role.models';

@Component({
  selector: 'app-permission-cards',

  imports: [TranslatePipe, HasPermissionDirective, PermissionResourcePipe],
  templateUrl: './permission-cards.component.html',
})
export class PermissionCardsComponent {
  readonly permissions = input.required<Permission[]>();
  protected readonly P = AppPermissions;

  readonly edit = output<Permission>();
}
