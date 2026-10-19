import { Menu, MenuContent, MenuItem, MenuTrigger } from '@angular/aria/menu';
import { Component, computed, inject, signal } from '@angular/core';
import { FormField, FormRoot, form, maxLength, minLength, required } from '@angular/forms/signals';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { HotToastService } from '@ngxpert/hot-toast';
import { AuthService } from '../../auth/auth.service';
import { AuthStore } from '../../auth/auth.store';
import { UserType } from '../../auth/user-type';
import { DynamicValidatorMessage } from '../../../shared/dynamic-signal-error/dynamic-error-message.directive';
import { ModalComponent } from '../../../shared/modal/modal.component';
import { userInitial } from '../../../shared/utils/user-display';

@Component({
  selector: 'app-user-menu',
  imports: [
    TranslatePipe,
    FormField,
    FormRoot,
    DynamicValidatorMessage,
    ModalComponent,
    Menu,
    MenuContent,
    MenuItem,
    MenuTrigger,
  ],
  templateUrl: './user-menu.component.html',
})
export class UserMenuComponent {
  readonly store = inject(AuthStore);
  private readonly api = inject(AuthService);
  private readonly toast = inject(HotToastService);
  private readonly translate = inject(TranslateService);

  readonly showPassword = signal(false);
  readonly saving = signal(false);
  readonly passwordError = signal<string | null>(null);

  readonly initials = computed(() => userInitial(this.store.user()?.name ?? '?'));
  readonly userTypeKey = computed(() => {
    switch (this.store.user()?.userType) {
      case UserType.Student:
        return 'users.userTypes.student';
      case UserType.Professor:
        return 'users.userTypes.professor';
      case UserType.TeachingAssistant:
        return 'users.userTypes.teachingAssistant';
      default:
        return null;
    }
  });

  private readonly passwordModel = signal({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  protected readonly passwordForm = form(
    this.passwordModel,
    (p) => {
      required(p.currentPassword);
      maxLength(p.currentPassword, 128);
      required(p.newPassword);
      minLength(p.newPassword, 8);
      maxLength(p.newPassword, 128);
      required(p.confirmPassword);
      maxLength(p.confirmPassword, 128);
    },
    {
      submission: {
        action: async (f) => {
          this.savePassword(f().value());
          return undefined;
        },
      },
    },
  );

  /** Menu items report their `value`; the menu has already closed itself. */
  protected pick(action: string) {
    switch (action) {
      case 'password':
        this.openPassword();
        break;
      case 'logout':
        this.logout();
        break;
    }
  }

  openPassword() {
    this.passwordError.set(null);
    this.passwordModel.set({ currentPassword: '', newPassword: '', confirmPassword: '' });
    this.showPassword.set(true);
  }

  closePassword() {
    if (this.saving()) return;
    this.showPassword.set(false);
    this.passwordError.set(null);
  }

  logout() {
    this.store.logout();
  }

  private savePassword(value: {
    currentPassword: string;
    newPassword: string;
    confirmPassword: string;
  }) {
    if (this.saving()) return;
    if (value.newPassword !== value.confirmPassword) {
      this.passwordError.set('auth.changePassword.mismatch');
      return;
    }
    this.saving.set(true);
    this.passwordError.set(null);
    this.api.changePassword(value.currentPassword, value.newPassword).subscribe({
      next: () => {
        this.saving.set(false);
        this.showPassword.set(false);
        this.toast.success(this.translate.instant('auth.changePassword.success'));
      },
      error: (err) => {
        this.saving.set(false);
        if (err?.status === 401) {
          this.passwordError.set('auth.changePassword.wrongCurrent');
        }
      },
    });
  }
}
