import { Component, OnInit, computed, input, output, signal } from '@angular/core';
import { FormField, FormRoot, disabled, form, required } from '@angular/forms/signals';
import { TranslatePipe } from '@ngx-translate/core';
import { YearOption } from '../../../../core/lookup/lookup.service';
import { DynamicValidatorMessage } from '../../../../shared/dynamic-signal-error/dynamic-error-message.directive';
import { SelectComponent, type SelectOption } from '../../../../shared/select/select.component';
import { dateRange } from '../../../../shared/signal-forms/date-range';
import { academicYearSelectOption } from '../../../../shared/utils/academic-options';
import { Term } from '../../models/academic.models';
import { TermType } from '../../../../shared/models/academic.enums';
import { ModalComponent } from '../../../../shared/modal/modal.component';

export interface TermFormValue {
  academicYearId: string;
  termType: TermType;
  startDate: string;
  endDate: string;
}

interface TermFormModel {
  academicYearId: string | null;
  termType: TermType;
  startDate: string;
  endDate: string;
}

@Component({
  selector: 'app-term-form-modal',

  imports: [
    FormField,
    FormRoot,
    TranslatePipe,
    DynamicValidatorMessage,
    SelectComponent,
    ModalComponent,
  ],
  templateUrl: './term-form-modal.component.html',
})
export class TermFormModalComponent implements OnInit {
  readonly years = input.required<YearOption[]>();
  readonly defaultYearId = input<string>('');
  readonly editing = input<Term | null>(null);
  readonly saving = input<boolean>(false);

  readonly closed = output<void>();
  readonly submitted = output<TermFormValue>();

  protected readonly yearOptions = computed(() => this.years().map(academicYearSelectOption));

  protected readonly termTypeOptions: readonly SelectOption<TermType>[] = [
    { value: TermType.Fall, label: 'Fall', labelKey: 'academic.fall' },
    { value: TermType.Spring, label: 'Spring', labelKey: 'academic.spring' },
    { value: TermType.Summer, label: 'Summer', labelKey: 'academic.summer' },
  ];

  private readonly isEditing = signal(false);

  private readonly model = signal<TermFormModel>({
    academicYearId: null,
    termType: TermType.Fall,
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
            academicYearId: v.academicYearId ?? '',
            termType: v.termType,
            startDate: v.startDate,
            endDate: v.endDate,
          });
          return undefined;
        },
      },
    },
  );

  ngOnInit() {
    const editing = this.editing();
    if (editing) {
      this.isEditing.set(true);
      this.model.set({
        academicYearId: editing.academicYearId,
        termType: editing.termType,
        startDate: editing.startDate.slice(0, 10),
        endDate: editing.endDate.slice(0, 10),
      });
    } else if (this.defaultYearId()) {
      this.model.update((m) => ({ ...m, academicYearId: this.defaultYearId() }));
    }
  }
}
