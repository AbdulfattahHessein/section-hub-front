import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormField, FormRoot, form, maxLength, minLength, required } from '@angular/forms/signals';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { HotToastService } from '@ngxpert/hot-toast';
import { MenuItem } from '@openng/optimus-ui/api';
import { Avatar } from '@openng/optimus-ui/avatar';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Dialog } from '@openng/optimus-ui/dialog';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Menu } from '@openng/optimus-ui/menu';
import { Message } from '@openng/optimus-ui/message';
import { Tag } from '@openng/optimus-ui/tag';
import { AuthService } from '../../auth/auth.service';
import { LanguageService } from '../../i18n/language.service';
import { AuthStore } from '../../auth/auth.store';
import { UserType } from '../../auth/user-type';
import { DynamicValidatorMessage } from '../../../shared/dynamic-signal-error/dynamic-error-message.directive';
import { userInitial } from '../../../shared/utils/user-display';

@Component({
  selector: 'app-user-menu',

  imports: [
    TranslatePipe,
    FormField,
    FormRoot,
    DynamicValidatorMessage,
    Avatar,
    ButtonDirective,
    Dialog,
    InputText,
    Menu,
    Message,
    Tag,
  ],
  templateUrl: './user-menu.component.html',
})
export class UserMenuComponent {
  readonly store = inject(AuthStore);
  private readonly api = inject(AuthService);
  private readonly toast = inject(HotToastService);
  private readonly translate = inject(TranslateService);
  private readonly lang = inject(LanguageService);

  /** Emits once the new language file is in place, so `instant` is safe. */
  private readonly langChanged = toSignal(this.translate.onLangChange, { initialValue: null });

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

  /**
   * The label under the name. The user type is a guess: the seeded administrator is stored as
   * type 2, which the enum calls "professor", so an admin was announced as دكتور. The role the
   * account actually carries is the truth; the type is only the fallback.
   */
  readonly roleLabel = computed(() => {
    this.langChanged();
    const role = this.store.user()?.roles?.find((r) => !!r?.trim());
    if (role) {
      const key = `users.roleNames.${role.trim().toLowerCase()}`;
      const translated = this.translate.instant(key);
      return translated === key ? role : translated;
    }
    const typeKey = this.userTypeKey();
    return typeKey ? this.translate.instant(typeKey) : null;
  });

  /** Menu entries announce their intent; the menu closes itself first. */
  readonly items = computed<MenuItem[]>(() => {
    this.langChanged();
    return [
      {
        // Deliberate, not one stray tap away from the notification bell.
        label: this.translate.instant('lang.switchTo'),
        icon: 'pi pi-globe',
        command: () => this.lang.toggle(),
      },
      {
        label: this.translate.instant('auth.changePassword.title'),
        icon: 'pi pi-key',
        command: () => this.openPassword(),
      },
      { separator: true },
      {
        label: this.translate.instant('nav.logout'),
        icon: 'pi pi-sign-out',
        styleClass: 'um-menu__danger',
        command: () => this.logout(),
      },
    ];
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

  /** The dialog asks to hide itself (X, Escape, mask) - same guard as the button. */
  protected onPasswordVisible(visible: boolean) {
    if (!visible) this.closePassword();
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
        if (err?.status === 401 || err?.status === 400 || err?.status === 422) {
          this.passwordError.set('auth.changePassword.wrongCurrent');
        }
      },
    });
  }
}
