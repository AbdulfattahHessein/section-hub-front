import { Component, computed, inject, input, model, output } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { TableModule } from '@openng/optimus-ui/table';
import { Tag } from '@openng/optimus-ui/tag';
import { AuthStore } from '../../../../core/auth/auth.store';
import { AppPermissions } from '../../../../core/auth/permissions';
import { User } from '../../models/user.models';
import { UserActionsMenuComponent } from '../user-actions-menu/user-actions-menu.component';

/**
 * User list in its table form: multi-select plus a per-row menu. Optimus' table
 * owns the selection internals, so this component only describes columns, rows
 * and the bulk bar; the page executes the bulk calls.
 */
@Component({
  selector: 'app-users-table',
  imports: [TranslatePipe, ButtonDirective, TableModule, Tag, UserActionsMenuComponent],
  templateUrl: './users-table.component.html',
})
export class UsersTableComponent {
  private readonly auth = inject(AuthStore);

  readonly users = input.required<User[]>();
  readonly loading = input(false);
  readonly bulkSaving = input(false);

  /** Rows ticked in the table; the page owns bulk actions. */
  readonly selection = model<User[]>([]);

  readonly edit = output<User>();
  readonly roles = output<User>();
  readonly password = output<User>();
  readonly toggleActive = output<User>();
  readonly remove = output<User>();
  readonly activateMany = output<User[]>();
  readonly deactivateMany = output<User[]>();

  protected readonly canUpdate = computed(() => this.auth.has(AppPermissions.usersUpdate));

  /** Each bulk action only fires when the selection contains a matching row. */
  protected readonly canActivateSelected = computed(() =>
    this.selection().some((user) => !user.isActive),
  );
  protected readonly canDeactivateSelected = computed(() =>
    this.selection().some((user) => user.isActive),
  );

  /** Rows authored in the template do not get Optimus' selected class. */
  protected isSelected(row: User) {
    return this.selection().some((picked) => picked.id === row.id);
  }
}
