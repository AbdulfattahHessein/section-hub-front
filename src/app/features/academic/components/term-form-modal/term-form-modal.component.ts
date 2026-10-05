import { Component, OnInit, input, output } from '@angular/core';
import {
  AbstractControl,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import { TranslatePipe } from '@ngx-translate/core';
import { DynamicValidatorMessage } from '../../../../shared/dynamic-error/core/dynamic-validator-message.directive';
import { YearOption } from '../../../../core/lookup/lookup.service';
import { Term, TermType } from '../../models/academic.models';

export interface TermFormValue {
  academicYearId: string;
  termType: TermType;
  startDate: string;
  endDate: string;
}

const dateRangeValidator: ValidatorFn = (
  group: AbstractControl,
): ValidationErrors | null => {
  const { startDate, endDate } = group.value as { startDate?: string; endDate?: string };
  if (startDate && endDate && new Date(endDate) <= new Date(startDate)) {
    return { dateRange: true };
  }
  return null;
};

@Component({
  selector: 'app-term-form-modal',
  standalone: true,
  imports: [ReactiveFormsModule, TranslatePipe, DynamicValidatorMessage],
  templateUrl: './term-form-modal.component.html',
})
export class TermFormModalComponent implements OnInit {
  readonly years = input.required<YearOption[]>();
  readonly defaultYearId = input<string>('');
  readonly editing = input<Term | null>(null);
  readonly saving = input<boolean>(false);
  readonly formError = input<string | null>(null);

  readonly closed = output<void>();
  readonly submitted = output<TermFormValue>();

  protected readonly termTypes = [TermType.Fall, TermType.Spring, TermType.Summer];

  readonly form = new FormGroup(
    {
      academicYearId: new FormControl<string>('', {
        nonNullable: true,
        validators: [Validators.required],
      }),
      termType: new FormControl<TermType>(TermType.Fall, {
        nonNullable: true,
        validators: [Validators.required],
      }),
      startDate: new FormControl<string>('', {
        nonNullable: true,
        validators: [Validators.required],
      }),
      endDate: new FormControl<string>('', {
        nonNullable: true,
        validators: [Validators.required],
      }),
    },
    { validators: dateRangeValidator },
  );

  ngOnInit(): void {
    const editing = this.editing();
    if (editing) {
      this.form.reset({
        academicYearId: editing.academicYearId,
        termType: editing.termType,
        startDate: editing.startDate.slice(0, 10),
        endDate: editing.endDate.slice(0, 10),
      });
      this.form.controls.academicYearId.disable();
    } else {
      this.form.reset({ academicYearId: this.defaultYearId(), termType: TermType.Fall });
    }
  }

  termTypeKey(t: TermType): string {
    return t === TermType.Fall
      ? 'academic.fall'
      : t === TermType.Spring
        ? 'academic.spring'
        : 'academic.summer';
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.submitted.emit(this.form.getRawValue());
  }
}
