import { Component, OnInit, computed, inject, input, output, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { FormField, FormRoot, disabled, form, required } from '@angular/forms/signals';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { DatePicker } from '@openng/optimus-ui/datepicker';
import { Dialog } from '@openng/optimus-ui/dialog';
import { Select } from '@openng/optimus-ui/select';
import { YearOption } from '../../../../core/lookup/lookup.service';
import { DynamicValidatorMessage } from '../../../../shared/dynamic-signal-error/dynamic-error-message.directive';
import { dateRange } from '../../../../shared/signal-forms/date-range';
import { TermType } from '../../../../shared/models/academic.enums';
import { Term } from '../../models/academic.models';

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
    FormsModule,
    TranslatePipe,
    ButtonDirective,
    DatePicker,
    Dialog,
    Select,
    DynamicValidatorMessage,
  ],
  templateUrl: './term-form-modal.component.html',
})
export class TermFormModalComponent implements OnInit {
  private readonly translate = inject(TranslateService);

  /** Labels are resolved with `instant`, so re-run when a file lands. */
  private readonly langChanged = toSignal(this.translate.onLangChange, { initialValue: null });

  readonly years = input.required<YearOption[]>();
  readonly defaultYearId = input<string>('');
  readonly editing = input<Term | null>(null);
  readonly saving = input<boolean>(false);

  readonly closed = output<void>();
  readonly submitted = output<TermFormValue>();

  protected readonly isEditing = computed(() => !!this.editing());

  protected readonly yearOptions = computed(() => {
    this.langChanged();
    return this.years().map((y) => ({
      value: y.id,
      label: y.isArchived
        ? this.translate.instant('academic.yearArchived', { name: y.name })
        : y.name,
    }));
  });

  protected readonly termTypeOptions = computed(() => {
    this.langChanged();
    return [
      { value: TermType.Fall, label: this.translate.instant('academic.fall') },
      { value: TermType.Spring, label: this.translate.instant('academic.spring') },
      { value: TermType.Summer, label: this.translate.instant('academic.summer') },
    ];
  });

  private readonly model = signal<TermFormModel>({
    academicYearId: null,
    termType: TermType.Fall,
    startDate: '',
    endDate: '',
  });

  /** Optimus' select is bound to plain values, not to a form field. */
  protected readonly academicYearId = computed(() => this.model().academicYearId);
  protected readonly termType = computed(() => this.model().termType);

  readonly termForm = form(
    this.model,
    (p) => {
      required(p.academicYearId);
      required(p.termType);
      required(p.startDate);
      required(p.endDate);
      dateRange(p.startDate, p.endDate);
      // A new term picks its year; an existing one cannot move between years.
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

  protected setAcademicYear(value: string | null) {
    this.model.update((m) => ({ ...m, academicYearId: value }));
  }

  protected setTermType(value: TermType) {
    this.model.update((m) => ({ ...m, termType: value }));
  }

  protected onVisibleChange(visible: boolean) {
    if (!visible) this.closed.emit();
  }
}
