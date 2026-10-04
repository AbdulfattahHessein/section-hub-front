import { Component, input, output } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { TranslatePipe } from '@ngx-translate/core';
import { DynamicValidatorMessage } from '../../../../shared/dynamic-error/core/dynamic-validator-message.directive';

@Component({
  selector: 'app-user-password-modal',
  standalone: true,
  imports: [ReactiveFormsModule, TranslatePipe, DynamicValidatorMessage],
  templateUrl: './user-password-modal.component.html',
})
export class UserPasswordModalComponent {
  readonly userName = input.required<string>();
  readonly saving = input<boolean>(false);
  readonly passwordError = input<string | null>(null);

  readonly closed = output<void>();
  readonly saved = output<string>();

  protected readonly passwordForm = new FormGroup({
    newPassword: new FormControl<string>('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(8), Validators.maxLength(128)],
    }),
  });

  save(): void {
    if (this.passwordForm.invalid) {
      this.passwordForm.markAllAsTouched();
      return;
    }
    this.saved.emit(this.passwordForm.getRawValue().newPassword);
  }
}
