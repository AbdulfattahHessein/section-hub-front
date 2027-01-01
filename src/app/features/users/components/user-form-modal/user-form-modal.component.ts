import { Component, OnInit, computed, inject, input, output, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import {
  FormField,
  FormRoot,
  applyWhen,
  disabled,
  email,
  form,
  maxLength,
  minLength,
  required,
} from '@angular/forms/signals';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Dialog } from '@openng/optimus-ui/dialog';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Select } from '@openng/optimus-ui/select';
import { UserType } from '../../../../core/auth/user-type';

/** Mirrors Domain/Modules/Identity/Role.Names — the server derives the type from these. */
const RoleNames = {
  Admin: 'Admin',
  LeadInstructor: 'عضو هيئة تدريس',
  TA: 'عضو هيئة معاونة',
  Student: 'طالب',
} as const;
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

// userType is numeric (enum) all the way down; the select carries it typed.
interface UserFormModel {
  name: string;
  email: string;
  password: string;
  roleName: string | null;
  userType: UserType;
  universityCode: string;
}

@Component({
  selector: 'app-user-form-modal',
  imports: [
    FormField,
    FormRoot,
    FormsModule,
    TranslatePipe,
    ButtonDirective,
    Dialog,
    InputText,
    Select,
    DynamicValidatorMessage,
  ],
  templateUrl: './user-form-modal.component.html',
})
export class UserFormModalComponent implements OnInit {
  private readonly translate = inject(TranslateService);

  /** Labels are resolved with `instant`, so re-run when a file lands. */
  private readonly langChanged = toSignal(this.translate.onLangChange, { initialValue: null });

  readonly roles = input.required<Role[]>();
  readonly editing = input<User | null>(null);
  readonly saving = input<boolean>(false);

  readonly closed = output<void>();
  readonly submitted = output<UserFormValue>();

  protected readonly isEditing = computed(() => !!this.editing());

  protected readonly roleOptions = computed(() =>
    this.roles().map((role) => ({ value: role.name, label: role.name })),
  );

  protected readonly userTypeOptions = computed(() => {
    this.langChanged();
    return [
      { value: UserType.Student, label: this.translate.instant('users.userTypes.student') },
      { value: UserType.Professor, label: this.translate.instant('users.userTypes.professor') },
      {
        value: UserType.TeachingAssistant,
        label: this.translate.instant('users.userTypes.teachingAssistant'),
      },
    ];
  });

  private readonly model = signal<UserFormModel>({
    name: '',
    email: '',
    password: '',
    roleName: null,
    userType: UserType.Student,
    universityCode: '',
  });

  /** Optimus' select is bound to plain values, not to a field. */
  protected readonly roleName = computed(() => this.model().roleName);
  protected readonly userType = computed(() => this.model().userType);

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
        ({ valueOf }) => valueOf(p.userType) === UserType.Student,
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
            roleName: v.roleName ?? '',
            userType: v.userType,
            universityCode: v.universityCode,
          });
          return undefined;
        },
      },
    },
  );

  ngOnInit() {
    const editing = this.editing();
    // Default role comes from the live roles list, never a hardcoded name.
    const fallbackRole = this.roles()[0]?.name ?? null;
    if (editing) {
      this.model.set({
        name: editing.name,
        email: editing.email,
        password: '',
        roleName: editing.roles[0] ?? fallbackRole,
        userType: this.typeForRole(editing.roles[0] ?? fallbackRole),
        universityCode: editing.universityCode ?? '',
      });
    } else {
      this.model.update((m) => ({
        ...m,
        roleName: fallbackRole,
        userType: this.typeForRole(fallbackRole),
      }));
    }
  }

  /**
   * The role decides the type, exactly as the API decides it: a «طالب» account carrying the
   * professor type is a login that lands in the staff area with nothing to do there. Picking a
   * role moves the type with it, so the two fields cannot contradict each other.
   */
  private static readonly typeByRole: Record<string, UserType> = {
    [RoleNames.Student]: UserType.Student,
    [RoleNames.TA]: UserType.TeachingAssistant,
    [RoleNames.LeadInstructor]: UserType.Professor,
    [RoleNames.Admin]: UserType.Professor,
  };

  private typeForRole(roleName: string | null): UserType {
    return (roleName && UserFormModalComponent.typeByRole[roleName]) || UserType.Student;
  }

  protected setRole(value: string | null) {
    this.model.update((m) => ({ ...m, roleName: value, userType: this.typeForRole(value) }));
  }

  /** Kept for the disabled select's binding; the value always comes from the role. */
  protected setUserType(value: UserType) {
    this.model.update((m) => ({ ...m, userType: value }));
  }

  protected onVisibleChange(visible: boolean) {
    if (!visible) this.closed.emit();
  }
}
