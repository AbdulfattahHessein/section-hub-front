import { Component, OnInit, input, output, signal } from '@angular/core';
import { FormField, FormRoot, form, maxLength, required } from '@angular/forms/signals';
import { TranslatePipe } from '@ngx-translate/core';
import { DynamicValidatorMessage } from '../../../../shared/dynamic-signal-error/dynamic-error-message.directive';
import { Role } from '../../models/role.models';
import { ModalComponent } from '../../../../shared/modal/modal.component';

export interface RoleFormValue {
  name: string;
  description: string;
}

@Component({
  selector: 'app-role-form-modal',

  imports: [FormField, FormRoot, TranslatePipe, DynamicValidatorMessage, ModalComponent],
  templateUrl: './role-form-modal.component.html',
})
export class RoleFormModalComponent implements OnInit {
  readonly editing = input<Role | null>(null);
  readonly saving = input<boolean>(false);

  readonly closed = output<void>();
  readonly submitted = output<RoleFormValue>();

  private readonly model = signal<RoleFormValue>({ name: '', description: '' });

  readonly roleForm = form(
    this.model,
    (p) => {
      required(p.name);
      maxLength(p.name, 64);
      maxLength(p.description, 500);
    },
    {
      submission: {
        action: async (f) => {
          this.submitted.emit({ ...f().value() });
          return undefined;
        },
      },
    },
  );

  ngOnInit() {
    const editing = this.editing();
    if (editing) {
      this.model.set({
        name: editing.name,
        description: editing.description ?? '',
      });
    }
  }
}
