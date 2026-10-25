import { Component, OnInit, input, output, signal } from '@angular/core';
import {
  FormField,
  FormRoot,
  disabled,
  form,
  maxLength,
  min,
  required,
} from '@angular/forms/signals';
import { TranslatePipe } from '@ngx-translate/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Dialog } from '@openng/optimus-ui/dialog';
import { InputText } from '@openng/optimus-ui/inputtext';
import { DisableWhenArchivedDirective } from '../../../../shared/disable-when-archived/disable-when-archived.directive';
import { DynamicValidatorMessage } from '../../../../shared/dynamic-signal-error/dynamic-error-message.directive';
import { CurriculumWeek } from '../../models/curriculum.models';

export interface WeekFormValue {
  courseOfferingId: string;
  weekNumber: number;
  title: string;
  objectives: string;
}

@Component({
  selector: 'app-week-form-modal',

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
  templateUrl: './week-form-modal.component.html',
})
export class WeekFormModalComponent implements OnInit {
  readonly defaultOfferingId = input<string>('');
  readonly defaultWeekNumber = input<number>(1);
  readonly editing = input<CurriculumWeek | null>(null);
  readonly saving = input<boolean>(false);

  readonly closed = output<void>();
  readonly submitted = output<WeekFormValue>();

  private readonly model = signal<WeekFormValue>({
    courseOfferingId: '',
    weekNumber: 1,
    title: '',
    objectives: '',
  });

  readonly weekForm = form(
    this.model,
    (p) => {
      required(p.courseOfferingId);
      required(p.weekNumber);
      min(p.weekNumber, 1);
      required(p.title);
      maxLength(p.title, 256);
      // Offering is fixed context (no input); always submitted from the model.
      disabled(p.courseOfferingId);
    },
    {
      submission: {
        action: async () => {
          const v = this.model();
          this.submitted.emit({ ...v, weekNumber: Number(v.weekNumber) });
          return undefined;
        },
      },
    },
  );

  ngOnInit() {
    const editing = this.editing();
    if (editing) {
      this.model.set({
        courseOfferingId: editing.courseOfferingId,
        weekNumber: editing.weekNumber,
        title: editing.title,
        objectives: editing.objectives ?? '',
      });
    } else {
      this.model.set({
        courseOfferingId: this.defaultOfferingId(),
        weekNumber: this.defaultWeekNumber(),
        title: '',
        objectives: '',
      });
    }
  }

  protected onVisibleChange(visible: boolean) {
    if (!visible) this.closed.emit();
  }
}
