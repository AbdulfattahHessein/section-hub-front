import { Component, computed, inject, input, output, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { MenuItem } from '@openng/optimus-ui/api';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Menu } from '@openng/optimus-ui/menu';
import { AuthStore } from '../../../../core/auth/auth.store';
import { AppPermissions } from '../../../../core/auth/permissions';
import { UserType } from '../../../../core/auth/user-type';
import { User } from '../../models/user.models';

/**
 * Per-row menu. Optimus' popup menu owns positioning and keyboard handling;
 * every row keeps its own instance, so no "active row" state is needed.
 */
@Component({
  selector: 'app-user-actions-menu',
  imports: [TranslatePipe, ButtonDirective, Menu],
  templateUrl: './user-actions-menu.component.html',
})
export class UserActionsMenuComponent {
  private readonly router = inject(Router);
  private readonly translate = inject(TranslateService);
  private readonly auth = inject(AuthStore);

  /** Labels are resolved with `instant`, so re-run when a file lands. */
  private readonly langChanged = toSignal(this.translate.onLangChange, { initialValue: null });

  private readonly menu = viewChild<Menu>('menu');

  readonly user = input.required<User>();

  readonly edit = output<void>();
  readonly roles = output<void>();
  readonly password = output<void>();
  readonly toggleActive = output<void>();
  readonly remove = output<void>();

  protected readonly items = computed<MenuItem[]>(() => {
    this.langChanged();
    const user = this.user();
    const items: MenuItem[] = [];

    if (
      user.userType === UserType.Student &&
      this.auth.has(AppPermissions.studentProfilesView)
    ) {
      items.push({
        label: this.translate.instant('profile.title'),
        icon: 'pi pi-user',
        command: () => void this.router.navigate(['/students', user.id, 'profile']),
      });
    }

    if (this.auth.has(AppPermissions.usersUpdate)) {
      if (items.length) items.push({ separator: true });
      items.push(
        {
          label: this.translate.instant('common.edit'),
          icon: 'pi pi-pencil',
          command: () => this.edit.emit(),
        },
        {
          label: this.translate.instant('users.manageRoles'),
          icon: 'pi pi-shield',
          command: () => this.roles.emit(),
        },
        {
          label: this.translate.instant('users.resetPassword'),
          icon: 'pi pi-key',
          command: () => this.password.emit(),
        },
        { separator: true },
        {
          label: this.translate.instant(user.isActive ? 'users.deactivate' : 'users.activate'),
          icon: user.isActive ? 'pi pi-ban' : 'pi pi-check-circle',
          styleClass: 'um-menu__danger',
          command: () => this.toggleActive.emit(),
        },
      );
    }

    // Deleting is a different act from deactivating: it frees the email and the university code
    // so the account can be created again, so it sits behind its own permission and its own word.
    if (this.auth.has(AppPermissions.usersDelete)) {
      if (items.length) items.push({ separator: true });
      items.push({
        label: this.translate.instant('users.deleteAccount'),
        icon: 'pi pi-trash',
        styleClass: 'um-menu__danger',
        command: () => this.remove.emit(),
      });
    }

    return items;
  });

  protected open(event: Event) {
    this.menu()?.toggle(event);
  }
}
