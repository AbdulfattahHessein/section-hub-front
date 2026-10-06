import { Component, input, output, signal } from '@angular/core';
import { FormField, FormRoot, form, maxLength, minLength, required } from '@angular/forms/signals';
import { TranslatePipe } from '@ngx-translate/core';
import { DynamicValidatorMessage } from '../../../../shared/dynamic-signal-error/dynamic-error-message.directive';

@Component({
  selector: 'app-user-password-modal',
  standalone: true,
  imports: [FormField, FormRoot, TranslatePipe, DynamicValidatorMessage],
  templateUrl: './user-password-modal.component.html',
})
export class UserPasswordModalComponent {
  readonly userName = input.required<string>();
  readonly saving = input<boolean>(false);

  readonly closed = output<void>();
  readonly saved = output<string>();

  private readonly model = signal({ newPassword: '' });

  protected readonly passwordForm = form(
    this.model,
    (p) => {
      required(p.newPassword);
      minLength(p.newPassword, 8);
      maxLength(p.newPassword, 128);
    },
    {
      submission: {
        action: async (f) => {
          this.saved.emit(f().value().newPassword);
          return undefined;
        },
      },
    },
  );
}
