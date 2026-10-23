import { Component, OnInit, input, output, signal } from '@angular/core';
import { FormField, FormRoot, form, maxLength, required } from '@angular/forms/signals';
import { TranslatePipe } from '@ngx-translate/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Dialog } from '@openng/optimus-ui/dialog';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Permission } from '../../models/role.models';

export interface PermissionFormValue {
  displayName: string;
  resource: string;
  action: string;
}

@Component({
  selector: 'app-permission-form-modal',
  imports: [FormField, FormRoot, TranslatePipe, ButtonDirective, Dialog, InputText],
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
          const value = f().value();
          this.submitted.emit({
            displayName: value.displayName.trim(),
            resource: value.resource.trim(),
            action: value.action.trim(),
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

  protected onVisibleChange(visible: boolean) {
    if (!visible) this.closed.emit();
  }
}
