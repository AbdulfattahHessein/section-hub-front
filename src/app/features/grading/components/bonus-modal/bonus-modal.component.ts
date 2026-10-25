import { Component, input, output, signal } from '@angular/core';
import { FormField, FormRoot, form, maxLength, min, required } from '@angular/forms/signals';
import { TranslatePipe } from '@ngx-translate/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Dialog } from '@openng/optimus-ui/dialog';
import { InputText } from '@openng/optimus-ui/inputtext';
import { DynamicValidatorMessage } from '../../../../shared/dynamic-signal-error/dynamic-error-message.directive';
import { DisableWhenArchivedDirective } from '../../../../shared/disable-when-archived/disable-when-archived.directive';
import { multipleOf } from '../../../../shared/signal-forms/multiple-of';
import { GradebookRow } from '../../models/grading.models';

export interface BonusFormValue {
  points: number;
  reason: string;
}

@Component({
  selector: 'app-bonus-modal',

  imports: [
    FormField,
    FormRoot,
    TranslatePipe,
    ButtonDirective,
    Dialog,
    InputText,
    DynamicValidatorMessage,
    DisableWhenArchivedDirective,
  ],
  templateUrl: './bonus-modal.component.html',
})
export class BonusModalComponent {
  readonly target = input.required<GradebookRow>();
  readonly saving = input<boolean>(false);

  readonly closed = output<void>();
  readonly submitted = output<BonusFormValue>();

  private readonly model = signal({ points: 1, reason: '' });

  readonly bonusForm = form(
    this.model,
    (p) => {
      required(p.points);
      min(p.points, 0.5);
      multipleOf(p.points, 0.5);
      required(p.reason);
      maxLength(p.reason, 500);
    },
    {
      submission: {
        action: async (f) => {
          const v = f().value();
          this.submitted.emit({ points: Number(v.points), reason: v.reason.trim() });
          return undefined;
        },
      },
    },
  );

  protected onVisibleChange(visible: boolean) {
    if (!visible) this.closed.emit();
  }
}
