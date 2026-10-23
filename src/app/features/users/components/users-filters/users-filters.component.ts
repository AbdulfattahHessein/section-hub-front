import { Component, computed, inject, input, model } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { IconField } from '@openng/optimus-ui/iconfield';
import { InputIcon } from '@openng/optimus-ui/inputicon';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Select } from '@openng/optimus-ui/select';
import { UserType } from '../../../../core/auth/user-type';
import { Role } from '../../models/user.models';

/** Search + three dropdowns. Values stay `null` when a filter is off. */
@Component({
  selector: 'app-users-filters',
  imports: [FormsModule, TranslatePipe, IconField, InputIcon, InputText, Select],
  templateUrl: './users-filters.component.html',
})
export class UsersFiltersComponent {
  private readonly translate = inject(TranslateService);

  /** Labels are resolved with `instant`, so re-run when a file lands. */
  private readonly langChanged = toSignal(this.translate.onLangChange, { initialValue: null });

  readonly search = model<string>('');
  readonly roles = input<Role[]>([]);
  readonly filterRole = model<string | null>(null);
  readonly filterUserType = model<UserType | null>(null);
  readonly filterActive = model<boolean | null>(null);

  protected readonly roleOptions = computed(() =>
    this.roles().map((role) => ({ value: role.name, label: role.name })),
  );

  protected readonly userTypeOptions = computed(() => {
    this.langChanged();
    return [
      { value: UserType.None, label: this.translate.instant('users.userTypes.none') },
      { value: UserType.Student, label: this.translate.instant('users.userTypes.student') },
      { value: UserType.Professor, label: this.translate.instant('users.userTypes.professor') },
      {
        value: UserType.TeachingAssistant,
        label: this.translate.instant('users.userTypes.teachingAssistant'),
      },
    ];
  });

  protected readonly activeOptions = computed(() => {
    this.langChanged();
    return [
      { value: true, label: this.translate.instant('users.active') },
      { value: false, label: this.translate.instant('users.inactive') },
    ];
  });
}
