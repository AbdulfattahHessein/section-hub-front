import { Component, OnInit, input, output, signal } from '@angular/core';
import { FormField, FormRoot, form, maxLength, required } from '@angular/forms/signals';
import { TranslatePipe } from '@ngx-translate/core';
import { DynamicValidatorMessage } from '../../../../shared/dynamic-signal-error/dynamic-error-message.directive';
import { Permission } from '../../models/role.models';
import { ModalComponent } from '../../../../shared/modal/modal.component';

export interface PermissionFormValue {
  displayName: string;
  resource: string;
  action: string;
}

@Component({
  selector: 'app-permission-form-modal',

  imports: [FormField, FormRoot, TranslatePipe, DynamicValidatorMessage, ModalComponent],
  templateUrl: './permission-form-modal.component.html',
})
export class PermissionFormModalComponent implements OnInit {
  readonly editing = input.required<Permission>();
  readonly saving = input<boolean>(false);

  readonly closed = output<void>();
  readonly submitted = output<PermissionFormValue>();

  private readonly model = signal<PermissionFormValue>({
    displayName: '',
    resource: '',
    action: '',
  });

  readonly permissionForm = form(
    this.model,
    (p) => {
      required(p.displayName);
      maxLength(p.displayName, 128);
      required(p.resource);
      maxLength(p.resource, 64);
      required(p.action);
      maxLength(p.action, 64);
    },
    {
      submission: {
        action: async (f) => {
          const v = f().value();
          this.submitted.emit({
            displayName: v.displayName.trim(),
            resource: v.resource.trim(),
            action: v.action.trim(),
          });
          return undefined;
        },
      },
    },
  );

  ngOnInit() {
    const editing = this.editing();
    this.model.set({
      displayName: editing.displayName,
      resource: editing.resource,
      action: editing.action,
    });
  }
}
