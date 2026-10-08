import { Component, input, output, signal } from '@angular/core';
import { FormField, FormRoot, form, required } from '@angular/forms/signals';
import { TranslatePipe } from '@ngx-translate/core';
import { DynamicValidatorMessage } from '../../../../shared/dynamic-signal-error/dynamic-error-message.directive';
import { DisableWhenArchivedDirective } from '../../../../shared/disable-when-archived/disable-when-archived.directive';
import { PersonOption } from '../../../../core/lookup/lookup.service';

@Component({
  selector: 'app-enroll-modal',

  imports: [
    FormField,
    FormRoot,
    TranslatePipe,
    DynamicValidatorMessage,
    DisableWhenArchivedDirective,
  ],
  templateUrl: './enroll-modal.component.html',
})
export class EnrollModalComponent {
  readonly students = input.required<PersonOption[]>();
  readonly saving = input<boolean>(false);

  readonly closed = output<void>();
  readonly submitted = output<string>();

  private readonly model = signal({ studentId: '' });

  readonly enrollForm = form(
    this.model,
    (p) => {
      required(p.studentId);
    },
    {
      submission: {
        action: async (f) => {
          this.submitted.emit(f().value().studentId);
          return undefined;
        },
      },
    },
  );
}
