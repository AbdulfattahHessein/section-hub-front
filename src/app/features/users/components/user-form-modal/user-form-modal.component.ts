import { Component, OnInit, input, output, signal } from '@angular/core';
import {
  FormField,
  FormRoot,
  applyWhen,
  disabled,
  form,
  maxLength,
  minLength,
  required,
  email,
} from '@angular/forms/signals';
import { TranslatePipe } from '@ngx-translate/core';
import { UserType } from '../../../../core/auth/user-type';
import { DynamicValidatorMessage } from '../../../../shared/dynamic-signal-error/dynamic-error-message.directive';
import { Role, User } from '../../models/user.models';

export interface UserFormValue {
  name: string;
  email: string;
  password: string;
  roleName: string;
  userType: UserType;
  universityCode: string;
}

// Native <select> values are strings; userType is numeric and converted on submit.
interface UserFormModel {
  name: string;
  email: string;
  password: string;
  roleName: string;
  userType: string;
  universityCode: string;
}

@Component({
  selector: 'app-user-form-modal',

  imports: [FormField, FormRoot, TranslatePipe, DynamicValidatorMessage],
  templateUrl: './user-form-modal.component.html',
})
export class UserFormModalComponent implements OnInit {
  readonly roles = input.required<Role[]>();
  readonly editing = input<User | null>(null);
  readonly saving = input<boolean>(false);

  readonly closed = output<void>();
  readonly submitted = output<UserFormValue>();

  protected readonly UserType = UserType;

  private readonly isEditing = signal(false);

  private readonly model = signal<UserFormModel>({
    name: '',
    email: '',
    password: '',
    roleName: '',
    userType: String(UserType.Student),
    universityCode: '',
  });

  readonly userForm = form(
    this.model,
    (p) => {
      required(p.name);
      maxLength(p.name, 256);
      required(p.email);
      email(p.email);
      maxLength(p.email, 320);
      required(p.password);
      minLength(p.password, 8);
      maxLength(p.password, 128);
      required(p.roleName);
      required(p.userType);
      maxLength(p.universityCode, 50);
      // University code is mandatory for students (backend rule).
      applyWhen(
        p.universityCode,
        ({ valueOf }) => valueOf(p.userType) === String(UserType.Student),
        (c) => {
          required(c);
        },
      );
      // Backend update supports name + code + type; email/role/password are fixed.
      // Hidden inputs in edit mode must be disabled or their `required` blocks submit.
      disabled(p.email, { when: () => this.isEditing() });
      disabled(p.password, { when: () => this.isEditing() });
      disabled(p.roleName, { when: () => this.isEditing() });
    },
    {
      submission: {
        action: async () => {
          // Read from the model: edit-disabled fields are still part of the payload shape.
          const v = this.model();
          this.submitted.emit({
            name: v.name,
            email: v.email,
            password: v.password,
            roleName: v.roleName,
            userType: Number(v.userType) as UserType,
            universityCode: v.universityCode,
          });
          return undefined;
        },
      },
    },
  );

  ngOnInit(): void {
    const editing = this.editing();
    // Default role comes from the live roles list, never a hardcoded name.
    const fallbackRole = this.roles()[0]?.name ?? '';
    if (editing) {
      this.isEditing.set(true);
      this.model.set({
        name: editing.name,
        email: editing.email,
        password: '',
        roleName: editing.roles[0] ?? fallbackRole,
        userType: String(editing.userType ?? UserType.None),
        universityCode: editing.universityCode ?? '',
      });
    } else {
      this.model.update((m) => ({
        ...m,
        roleName: fallbackRole,
        userType: String(UserType.Student),
      }));
    }
  }
}
