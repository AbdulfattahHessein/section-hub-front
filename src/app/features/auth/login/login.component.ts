import { Component, inject, signal } from '@angular/core';
import { FormField, FormRoot, email, form, required } from '@angular/forms/signals';
import { TranslatePipe } from '@ngx-translate/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Message } from '@openng/optimus-ui/message';
import { AuthStore } from '../../../core/auth/auth.store';
import { LanguageService } from '../../../core/i18n/language.service';
import { ThemeService } from '../../../core/theme/theme.service';
import { DynamicValidatorMessage } from '../../../shared/dynamic-signal-error/dynamic-error-message.directive';

interface LoginFormModel {
  email: string;
  password: string;
}

@Component({
  selector: 'app-login',

  imports: [
    FormField,
    FormRoot,
    TranslatePipe,
    DynamicValidatorMessage,
    ButtonDirective,
    InputText,
    Message,
  ],
  templateUrl: './login.component.html',
  styleUrl: './login.component.css',
})
export class LoginComponent {
  readonly store = inject(AuthStore);
  readonly lang = inject(LanguageService);
  readonly theme = inject(ThemeService);

  private readonly model = signal<LoginFormModel>({ email: '', password: '' });

  readonly loginForm = form(
    this.model,
    (p) => {
      required(p.email);
      email(p.email);
      required(p.password);
    },
    {
      submission: {
        action: async (f) => {
          if (this.store.loading()) return undefined;
          const { email, password } = f().value();
          this.store.login(email.trim(), password);
          return undefined;
        },
      },
    },
  );
}
