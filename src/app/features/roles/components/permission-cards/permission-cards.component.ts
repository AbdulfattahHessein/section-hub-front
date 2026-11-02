import { Component, input, output } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { Avatar } from '@openng/optimus-ui/avatar';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Tag } from '@openng/optimus-ui/tag';
import { Card } from '@openng/optimus-ui/card';
import { HasPermissionDirective } from '../../../../core/auth/has-permission.directive';
import { AppPermissions } from '../../../../core/auth/permissions';
import { PermissionResourcePipe } from '../../../../shared/pipes/permission-resource.pipe';
import { Permission } from '../../models/role.models';

@Component({
  selector: 'app-permission-cards',
  imports: [
    Card,
    Avatar,
    TranslatePipe,
    ButtonDirective,
    Tag,
    HasPermissionDirective,
    PermissionResourcePipe,
  ],
  templateUrl: './permission-cards.component.html',
})
export class PermissionCardsComponent {
  readonly permissions = input.required<Permission[]>();
  protected readonly P = AppPermissions;

  readonly edit = output<Permission>();
}
