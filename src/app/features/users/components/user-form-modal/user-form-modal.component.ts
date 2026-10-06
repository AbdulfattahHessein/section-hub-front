import { Component, OnInit, input, output } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { TranslatePipe } from '@ngx-translate/core';
import { UserType } from '../../../../core/auth/user-type';
import { DynamicValidatorMessage } from '../../../../shared/dynamic-error/core/dynamic-validator-message.directive';
import { Role, User } from '../../models/user.models';

export interface UserFormValue {
  name: string;
  email: string;
  password: string;
  roleName: string;
  userType: UserType;
  universityCode: string;
}

@Component({
  selector: 'app-user-form-modal',
  standalone: true,
  imports: [ReactiveFormsModule, TranslatePipe, DynamicValidatorMessage],
  templateUrl: './user-form-modal.component.html',
})
export class UserFormModalComponent implements OnInit {
  readonly roles = input.required<Role[]>();
  readonly editing = input<User | null>(null);
  readonly saving = input<boolean>(false);

  readonly closed = output<void>();
  readonly submitted = output<UserFormValue>();

  protected readonly UserType = UserType;

  readonly form = new FormGroup({
    name: new FormControl<string>('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(256)],
    }),
    email: new FormControl<string>('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email, Validators.maxLength(320)],
    }),
    password: new FormControl<string>('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(8), Validators.maxLength(128)],
    }),
    roleName: new FormControl<string>('', {
      nonNullable: true,
      validators: [Validators.required],
    }),
    userType: new FormControl<UserType>(UserType.Student, {
      nonNullable: true,
      validators: [Validators.required],
    }),
    universityCode: new FormControl<string>('', { nonNullable: true }),
  });

  ngOnInit(): void {
    const editing = this.editing();
    // Default role comes from the live roles list, never a hardcoded name.
    const fallbackRole = this.roles()[0]?.name ?? '';
    if (editing) {
      this.form.reset({
        name: editing.name,
        email: editing.email,
        password: '',
        roleName: editing.roles[0] ?? fallbackRole,
        userType: editing.userType ?? UserType.None,
        universityCode: editing.universityCode ?? '',
      });
      // Backend update supports name + code + type; email/role are fixed.
      this.form.controls.email.disable();
      this.form.controls.password.disable();
      this.form.controls.roleName.disable();
    }
    // University code is mandatory for students (backend rule).
    this.form.controls.userType.valueChanges.subscribe((userType) => {
      const code = this.form.controls.universityCode;
      if (userType === UserType.Student) {
        code.setValidators([Validators.required, Validators.maxLength(50)]);
      } else {
        code.setValidators([Validators.maxLength(50)]);
      }
      code.updateValueAndValidity();
    });
    if (!editing) {
      this.form.controls.roleName.setValue(fallbackRole);
      this.form.controls.userType.setValue(UserType.Student);
    }
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.submitted.emit(this.form.getRawValue());
  }
}
