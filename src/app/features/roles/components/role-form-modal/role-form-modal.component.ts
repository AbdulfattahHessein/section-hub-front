import { Component, OnInit, input, output } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { TranslatePipe } from '@ngx-translate/core';
import { DynamicValidatorMessage } from '../../../../shared/dynamic-error/core/dynamic-validator-message.directive';
import { Role } from '../../models/role.models';

export interface RoleFormValue {
  name: string;
  description: string;
  canEnroll: boolean;
  canTeach: boolean;
  canLead: boolean;
}

@Component({
  selector: 'app-role-form-modal',
  standalone: true,
  imports: [ReactiveFormsModule, TranslatePipe, DynamicValidatorMessage],
  templateUrl: './role-form-modal.component.html',
})
export class RoleFormModalComponent implements OnInit {
  readonly editing = input<Role | null>(null);
  readonly saving = input<boolean>(false);
  readonly formError = input<string | null>(null);

  readonly closed = output<void>();
  readonly submitted = output<RoleFormValue>();

  readonly form = new FormGroup({
    name: new FormControl<string>('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(64)],
    }),
    description: new FormControl<string>('', {
      nonNullable: true,
      validators: [Validators.maxLength(500)],
    }),
    canEnroll: new FormControl<boolean>(false, { nonNullable: true }),
    canTeach: new FormControl<boolean>(false, { nonNullable: true }),
    canLead: new FormControl<boolean>(false, { nonNullable: true }),
  });

  ngOnInit(): void {
    const editing = this.editing();
    if (editing) {
      this.form.reset({
        name: editing.name,
        description: editing.description ?? '',
        canEnroll: editing.canEnroll,
        canTeach: editing.canTeach,
        canLead: editing.canLead,
      });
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
