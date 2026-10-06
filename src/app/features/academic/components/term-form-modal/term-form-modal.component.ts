import { Component, OnInit, input, output, signal } from '@angular/core';
import { FormField, FormRoot, disabled, form, required } from '@angular/forms/signals';
import { TranslatePipe } from '@ngx-translate/core';
import { DynamicValidatorMessage } from '../../../../shared/dynamic-signal-error/dynamic-error-message.directive';
import { dateRange } from '../../../../shared/signal-forms/date-range';
import { YearOption } from '../../../../core/lookup/lookup.service';
import { Term, TermType } from '../../models/academic.models';

export interface TermFormValue {
  academicYearId: string;
  termType: TermType;
  startDate: string;
  endDate: string;
}

// Native <select> values are strings; TermType is numeric and converted on submit.
interface TermFormModel {
  academicYearId: string;
  termType: string;
  startDate: string;
  endDate: string;
}

@Component({
  selector: 'app-term-form-modal',
  standalone: true,
  imports: [FormField, FormRoot, TranslatePipe, DynamicValidatorMessage],
  templateUrl: './term-form-modal.component.html',
})
export class TermFormModalComponent implements OnInit {
  readonly years = input.required<YearOption[]>();
  readonly defaultYearId = input<string>('');
  readonly editing = input<Term | null>(null);
  readonly saving = input<boolean>(false);

  readonly closed = output<void>();
  readonly submitted = output<TermFormValue>();

  protected readonly termTypes = [TermType.Fall, TermType.Spring, TermType.Summer];

  private readonly isEditing = signal(false);

  private readonly model = signal<TermFormModel>({
    academicYearId: '',
    termType: String(TermType.Fall),
    startDate: '',
    endDate: '',
  });

  readonly termForm = form(
    this.model,
    (p) => {
      required(p.academicYearId);
      required(p.termType);
      required(p.startDate);
      required(p.endDate);
      dateRange(p.startDate, p.endDate);
      disabled(p.academicYearId, { when: () => this.isEditing() });
    },
    {
      submission: {
        action: async () => {
          const v = this.model();
          this.submitted.emit({
            academicYearId: v.academicYearId,
            termType: Number(v.termType) as TermType,
            startDate: v.startDate,
            endDate: v.endDate,
          });
          return undefined;
        },
      },
    },
  );

  ngOnInit(): void {
    const editing = this.editing();
    if (editing) {
      this.isEditing.set(true);
      this.model.set({
        academicYearId: editing.academicYearId,
        termType: String(editing.termType),
        startDate: editing.startDate.slice(0, 10),
        endDate: editing.endDate.slice(0, 10),
      });
    } else if (this.defaultYearId()) {
      this.model.update((m) => ({ ...m, academicYearId: this.defaultYearId() }));
    }
  }

  termTypeKey(t: TermType): string {
    return t === TermType.Fall
      ? 'academic.fall'
      : t === TermType.Spring
        ? 'academic.spring'
        : 'academic.summer';
  }
}
