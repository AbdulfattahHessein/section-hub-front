import { Component, OnInit, input, output } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { TranslatePipe } from '@ngx-translate/core';
import { DynamicValidatorMessage } from '../../../../shared/dynamic-error/core/dynamic-validator-message.directive';
import { Permission } from '../../models/role.models';

export interface PermissionFormValue {
  displayName: string;
  resource: string;
  action: string;
}

@Component({
  selector: 'app-permission-form-modal',
  standalone: true,
  imports: [ReactiveFormsModule, TranslatePipe, DynamicValidatorMessage],
  templateUrl: './permission-form-modal.component.html',
})
export class PermissionFormModalComponent implements OnInit {
  readonly editing = input.required<Permission>();
  readonly saving = input<boolean>(false);
  readonly formError = input<string | null>(null);

  readonly closed = output<void>();
  readonly submitted = output<PermissionFormValue>();

  readonly form = new FormGroup({
    displayName: new FormControl<string>('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(128)],
    }),
    resource: new FormControl<string>('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(64)],
    }),
    action: new FormControl<string>('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(64)],
    }),
  });

  ngOnInit(): void {
    const editing = this.editing();
    this.form.reset({
      displayName: editing.displayName,
      resource: editing.resource,
      action: editing.action,
    });
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    this.submitted.emit({
      displayName: v.displayName.trim(),
      resource: v.resource.trim(),
      action: v.action.trim(),
    });
  }
}
