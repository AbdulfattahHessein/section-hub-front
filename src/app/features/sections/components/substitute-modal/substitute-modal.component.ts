import { Component, input, output, signal } from '@angular/core';
import { FormField, FormRoot, form, maxLength, required } from '@angular/forms/signals';
import { TranslatePipe } from '@ngx-translate/core';
import { DynamicValidatorMessage } from '../../../../shared/dynamic-signal-error/dynamic-error-message.directive';
import { DisableWhenArchivedDirective } from '../../../../shared/disable-when-archived/disable-when-archived.directive';
import { PersonOption } from '../../../../core/lookup/lookup.service';
import { Session } from '../../models/section.models';

export interface SubstituteFormValue {
  taId: string;
  changeReason: string;
}

@Component({
  selector: 'app-substitute-modal',

  imports: [
    FormField,
    FormRoot,
    TranslatePipe,
    DynamicValidatorMessage,
    DisableWhenArchivedDirective,
  ],
  templateUrl: './substitute-modal.component.html',
})
export class SubstituteModalComponent {
  readonly target = input.required<Session>();
  readonly tas = input.required<PersonOption[]>();
  readonly saving = input<boolean>(false);

  readonly closed = output<void>();
  readonly submitted = output<SubstituteFormValue>();

  private readonly model = signal({ taId: '', changeReason: '' });

  readonly substituteForm = form(
    this.model,
    (p) => {
      required(p.taId);
      required(p.changeReason);
      maxLength(p.changeReason, 500);
    },
    {
      submission: {
        action: async (f) => {
          const v = f().value();
          this.submitted.emit({ taId: v.taId, changeReason: v.changeReason.trim() });
          return undefined;
        },
      },
    },
  );
}
