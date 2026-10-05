import { Component, input, output, signal } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { HasPermissionDirective } from '../../../../core/auth/has-permission.directive';
import { AppPermissions } from '../../../../core/auth/permissions';
import { Role } from '../../models/role.models';

@Component({
  selector: 'app-role-cards',
  standalone: true,
  imports: [TranslatePipe, HasPermissionDirective],
  templateUrl: './role-cards.component.html',
})
export class RoleCardsComponent {
  readonly roles = input.required<Role[]>();
  protected readonly P = AppPermissions;
  protected readonly pendingDeleteId = signal<string | null>(null);

  readonly permissions = output<Role>();
  readonly edit = output<Role>();
  readonly delete = output<Role>();

  confirmDelete(row: Role): void {
    if (this.pendingDeleteId() !== row.id) {
      this.pendingDeleteId.set(row.id);
      return;
    }
    this.pendingDeleteId.set(null);
    this.delete.emit(row);
  }
}
