import { Component, OnInit, input, output, signal } from '@angular/core';
import { FormField, FormRoot, form, maxLength, required } from '@angular/forms/signals';
import { TranslatePipe } from '@ngx-translate/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { DatePicker } from '@openng/optimus-ui/datepicker';
import { Dialog } from '@openng/optimus-ui/dialog';
import { InputText } from '@openng/optimus-ui/inputtext';
import { DynamicValidatorMessage } from '../../../../shared/dynamic-signal-error/dynamic-error-message.directive';
import { dateRange } from '../../../../shared/signal-forms/date-range';
import { AcademicYear } from '../../models/academic.models';

export interface YearFormValue {
  name: string;
  startDate: string;
  endDate: string;
}

@Component({
  selector: 'app-year-form-modal',

  imports: [
    FormField,
    FormRoot,
    TranslatePipe,
    ButtonDirective,
    DatePicker,
    Dialog,
    InputText,
    DynamicValidatorMessage,
  ],
  templateUrl: './year-form-modal.component.html',
})
export class YearFormModalComponent implements OnInit {
  readonly editing = input<AcademicYear | null>(null);
  readonly saving = input<boolean>(false);

  readonly closed = output<void>();
  readonly submitted = output<YearFormValue>();

  private readonly model = signal<YearFormValue>({ name: '', startDate: '', endDate: '' });

  readonly yearForm = form(
    this.model,
    (p) => {
      required(p.name);
      maxLength(p.name, 32);
      required(p.startDate);
      required(p.endDate);
      dateRange(p.startDate, p.endDate);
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
        startDate: editing.startDate.slice(0, 10),
        endDate: editing.endDate.slice(0, 10),
      });
    }
  }

  protected onVisibleChange(visible: boolean) {
    if (!visible) this.closed.emit();
  }
}
