import { Component, OnInit, input, output } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { TranslatePipe } from '@ngx-translate/core';
import { DynamicValidatorMessage } from '../../../../shared/dynamic-error/core/dynamic-validator-message.directive';
import { CurriculumWeek } from '../../models/curriculum.models';

export interface WeekFormValue {
  courseOfferingId: string;
  weekNumber: number;
  title: string;
  objectives: string;
}

@Component({
  selector: 'app-week-form-modal',
  standalone: true,
  imports: [ReactiveFormsModule, TranslatePipe, DynamicValidatorMessage],
  templateUrl: './week-form-modal.component.html',
})
export class WeekFormModalComponent implements OnInit {
  readonly defaultOfferingId = input<string>('');
  readonly defaultWeekNumber = input<number>(1);
  readonly editing = input<CurriculumWeek | null>(null);
  readonly saving = input<boolean>(false);
  readonly formError = input<string | null>(null);

  readonly closed = output<void>();
  readonly submitted = output<WeekFormValue>();

  readonly form = new FormGroup({
    courseOfferingId: new FormControl<string>('', {
      nonNullable: true,
      validators: [Validators.required],
    }),
    weekNumber: new FormControl<number>(1, {
      nonNullable: true,
      validators: [Validators.required, Validators.min(1)],
    }),
    title: new FormControl<string>('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(256)],
    }),
    objectives: new FormControl<string>('', { nonNullable: true }),
  });

  ngOnInit(): void {
    const editing = this.editing();
    if (editing) {
      this.form.reset({
        courseOfferingId: editing.courseOfferingId,
        weekNumber: editing.weekNumber,
        title: editing.title,
        objectives: editing.objectives ?? '',
      });
    } else {
      this.form.reset({
        courseOfferingId: this.defaultOfferingId(),
        weekNumber: this.defaultWeekNumber(),
        title: '',
        objectives: '',
      });
    }
    this.form.controls.courseOfferingId.disable();
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    this.submitted.emit({ ...v, weekNumber: Number(v.weekNumber) });
  }
}
