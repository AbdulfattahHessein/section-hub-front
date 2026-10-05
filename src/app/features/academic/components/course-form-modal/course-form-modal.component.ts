import { Component, OnInit, input, output } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { TranslatePipe } from '@ngx-translate/core';
import { DynamicValidatorMessage } from '../../../../shared/dynamic-error/core/dynamic-validator-message.directive';
import { Course } from '../../models/academic.models';

export interface CourseFormValue {
  code: string;
  title: string;
  department: string;
  academicLevel: number;
}

@Component({
  selector: 'app-course-form-modal',
  standalone: true,
  imports: [ReactiveFormsModule, TranslatePipe, DynamicValidatorMessage],
  templateUrl: './course-form-modal.component.html',
})
export class CourseFormModalComponent implements OnInit {
  readonly editing = input<Course | null>(null);
  readonly saving = input<boolean>(false);
  readonly formError = input<string | null>(null);

  readonly closed = output<void>();
  readonly submitted = output<CourseFormValue>();

  readonly form = new FormGroup({
    code: new FormControl<string>('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(32)],
    }),
    title: new FormControl<string>('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(256)],
    }),
    department: new FormControl<string>('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(128)],
    }),
    academicLevel: new FormControl<number>(1, {
      nonNullable: true,
      validators: [Validators.required, Validators.min(1), Validators.max(7)],
    }),
  });

  ngOnInit(): void {
    const editing = this.editing();
    if (editing) {
      this.form.reset({
        code: editing.code,
        title: editing.title,
        department: editing.department,
        academicLevel: editing.academicLevel,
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
