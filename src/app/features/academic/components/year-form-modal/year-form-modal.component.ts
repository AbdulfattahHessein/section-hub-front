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
import { AcademicYear } from '../../models/academic.models';

export interface YearFormValue {
  name: string;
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
  selector: 'app-year-form-modal',
  standalone: true,
  imports: [ReactiveFormsModule, TranslatePipe, DynamicValidatorMessage],
  templateUrl: './year-form-modal.component.html',
})
export class YearFormModalComponent implements OnInit {
  readonly editing = input<AcademicYear | null>(null);
  readonly saving = input<boolean>(false);
  readonly formError = input<string | null>(null);

  readonly closed = output<void>();
  readonly submitted = output<YearFormValue>();

  readonly form = new FormGroup(
    {
      name: new FormControl<string>('', {
        nonNullable: true,
        validators: [Validators.required, Validators.maxLength(32)],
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
        name: editing.name,
        startDate: editing.startDate.slice(0, 10),
        endDate: editing.endDate.slice(0, 10),
      });
    }
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.submitted.emit(this.form.getRawValue());
  }
}
