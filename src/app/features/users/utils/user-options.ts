import type { SelectOption } from '../../../shared/select/select.component';
import { UserType } from '../../../core/auth/user-type';

/** Static select options (labels translate via `labelKey` inside app-select). */
export const USER_TYPE_OPTIONS: readonly SelectOption<UserType>[] = [
  { value: UserType.None, label: 'None', labelKey: 'users.userTypes.none' },
  { value: UserType.Student, label: 'Student', labelKey: 'users.userTypes.student' },
  { value: UserType.Professor, label: 'Professor', labelKey: 'users.userTypes.professor' },
  {
    value: UserType.TeachingAssistant,
    label: 'Teaching assistant',
    labelKey: 'users.userTypes.teachingAssistant',
  },
];

export const ACTIVE_OPTIONS: readonly SelectOption<boolean>[] = [
  { value: true, label: 'Active', labelKey: 'users.active' },
  { value: false, label: 'Inactive', labelKey: 'users.inactive' },
];
