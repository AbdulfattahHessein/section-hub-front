import { Component, OnInit, inject, input, output } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { DynamicValidatorMessage } from '../../../../shared/dynamic-error/core/dynamic-validator-message.directive';
import {
  CourseOption,
  PersonOption,
  TermOption,
} from '../../../../core/lookup/lookup.service';
import { Offering, TermType } from '../../models/academic.models';

export interface OfferingFormValue {
  courseId: string;
  termId: string;
  leadInstructorId: string;
  yearWorkMaxScore: number;
}

@Component({
  selector: 'app-offering-form-modal',
  standalone: true,
  imports: [ReactiveFormsModule, TranslatePipe, DynamicValidatorMessage],
  templateUrl: './offering-form-modal.component.html',
})
export class OfferingFormModalComponent implements OnInit {
  private readonly translate = inject(TranslateService);

  readonly courses = input.required<CourseOption[]>();
  readonly terms = input.required<TermOption[]>();
  readonly instructors = input.required<PersonOption[]>();
  readonly defaultTermId = input<string>('');
  readonly editing = input<Offering | null>(null);
  readonly saving = input<boolean>(false);
  readonly formError = input<string | null>(null);

  readonly closed = output<void>();
  readonly submitted = output<OfferingFormValue>();

  readonly form = new FormGroup({
    courseId: new FormControl<string>('', {
      nonNullable: true,
      validators: [Validators.required],
    }),
    termId: new FormControl<string>('', {
      nonNullable: true,
      validators: [Validators.required],
    }),
    leadInstructorId: new FormControl<string>('', {
      nonNullable: true,
      validators: [Validators.required],
    }),
    yearWorkMaxScore: new FormControl<number>(20, {
      nonNullable: true,
      validators: [Validators.required, Validators.min(0.01)],
    }),
  });

  ngOnInit(): void {
    const editing = this.editing();
    if (editing) {
      // Backend update supports instructor + score only; course/term are fixed.
      this.form.reset({
        courseId: editing.courseId,
        termId: editing.termId,
        leadInstructorId: editing.leadInstructorId,
        yearWorkMaxScore: editing.yearWorkMaxScore,
      });
      this.form.controls.courseId.disable();
      this.form.controls.termId.disable();
    } else {
      // The term is fixed to the global selection.
      this.form.reset({
        courseId: '',
        termId: this.defaultTermId(),
        leadInstructorId: '',
        yearWorkMaxScore: 20,
      });
      this.form.controls.termId.disable();
    }
  }

  termTypeKey(t: TermType): string {
    return t === TermType.Fall
      ? 'academic.fall'
      : t === TermType.Spring
        ? 'academic.spring'
        : 'academic.summer';
  }

  termLabel(t: TermOption): string {
    return `${t.academicYearName} — ${this.translate.instant(this.termTypeKey(t.termType))}`;
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.submitted.emit(this.form.getRawValue());
  }
}
