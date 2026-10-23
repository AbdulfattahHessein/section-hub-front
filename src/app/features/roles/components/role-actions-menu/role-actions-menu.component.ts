import { Component, computed, inject, input, output, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { MenuItem } from '@openng/optimus-ui/api';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Menu } from '@openng/optimus-ui/menu';
import { AuthStore } from '../../../../core/auth/auth.store';
import { AppPermissions } from '../../../../core/auth/permissions';
import { Role } from '../../models/role.models';

/**
 * Per-role menu. Optimus' popup menu owns positioning and keyboard handling;
 * every row keeps its own instance, so no "active row" state is needed.
 */
@Component({
  selector: 'app-role-actions-menu',
  imports: [TranslatePipe, ButtonDirective, Menu],
  templateUrl: './role-actions-menu.component.html',
})
export class RoleActionsMenuComponent {
  private readonly translate = inject(TranslateService);
  private readonly auth = inject(AuthStore);

  /** Labels are resolved with `instant`, so re-run when a file lands. */
  private readonly langChanged = toSignal(this.translate.onLangChange, { initialValue: null });

  private readonly menu = viewChild<Menu>('menu');

  readonly role = input.required<Role>();

  readonly permissions = output<void>();
  readonly edit = output<void>();
  readonly delete = output<void>();

  protected readonly items = computed<MenuItem[]>(() => {
    this.langChanged();
    const items: MenuItem[] = [];

    if (this.auth.has(AppPermissions.rolesUpdate)) {
      items.push(
        {
          label: this.translate.instant('roles.permissions'),
          icon: 'pi pi-shield',
          command: () => this.permissions.emit(),
        },
        {
          label: this.translate.instant('common.edit'),
          icon: 'pi pi-pencil',
          command: () => this.edit.emit(),
        },
      );
    }

    if (this.auth.has(AppPermissions.rolesDelete)) {
      if (items.length) items.push({ separator: true });
      items.push({
        label: this.translate.instant('common.delete'),
        icon: 'pi pi-trash',
        styleClass: 'um-menu__danger',
        command: () => this.delete.emit(),
      });
    }

    return items;
  });

  protected open(event: Event) {
    this.menu()?.toggle(event);
  }
}
