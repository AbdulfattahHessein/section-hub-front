import { Component, OnInit, input, output } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { TranslatePipe } from '@ngx-translate/core';
import { DynamicValidatorMessage } from '../../../../shared/dynamic-error/core/dynamic-validator-message.directive';
import { WeekOption } from '../../../../core/lookup/lookup.service';
import { AssessmentCategory, AssessmentItem } from '../../models/grading.models';

export interface ItemFormValue {
  courseOfferingId: string;
  curriculumWeekId: string | null;
  title: string;
  category: AssessmentCategory;
  maxScore: number;
}

@Component({
  selector: 'app-item-form-modal',
  standalone: true,
  imports: [ReactiveFormsModule, TranslatePipe, DynamicValidatorMessage],
  templateUrl: './item-form-modal.component.html',
})
export class ItemFormModalComponent implements OnInit {
  readonly weeks = input.required<WeekOption[]>();
  readonly defaultOfferingId = input<string>('');
  readonly editing = input<AssessmentItem | null>(null);
  readonly saving = input<boolean>(false);
  readonly formError = input<string | null>(null);

  readonly closed = output<void>();
  readonly submitted = output<ItemFormValue>();

  protected readonly categories = [
    AssessmentCategory.Quiz,
    AssessmentCategory.LabTask,
    AssessmentCategory.Project,
    AssessmentCategory.Oral,
  ];

  readonly form = new FormGroup({
    courseOfferingId: new FormControl<string>('', {
      nonNullable: true,
      validators: [Validators.required],
    }),
    curriculumWeekId: new FormControl<string>('', { nonNullable: true }),
    title: new FormControl<string>('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(256)],
    }),
    category: new FormControl<AssessmentCategory>(AssessmentCategory.Quiz, { nonNullable: true }),
    maxScore: new FormControl<number>(10, {
      nonNullable: true,
      validators: [Validators.required, Validators.min(0.01)],
    }),
  });

  ngOnInit(): void {
    const editing = this.editing();
    if (editing) {
      this.form.reset({
        courseOfferingId: editing.courseOfferingId,
        curriculumWeekId: editing.curriculumWeekId ?? '',
        title: editing.title,
        category: editing.category,
        maxScore: editing.maxScore,
      });
      // Backend update supports title + maxScore only.
      this.form.controls.courseOfferingId.disable();
      this.form.controls.category.disable();
    } else {
      this.form.reset({
        courseOfferingId: this.defaultOfferingId(),
        curriculumWeekId: '',
        title: '',
        category: AssessmentCategory.Quiz,
        maxScore: 10,
      });
    }
  }

  categoryKey(c: AssessmentCategory): string {
    switch (c) {
      case AssessmentCategory.Quiz:
        return 'grading.quiz';
      case AssessmentCategory.LabTask:
        return 'grading.labTask';
      case AssessmentCategory.Project:
        return 'grading.project';
      case AssessmentCategory.Oral:
        return 'grading.oral';
    }
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    this.submitted.emit({
      courseOfferingId: v.courseOfferingId,
      curriculumWeekId: v.curriculumWeekId || null,
      title: v.title.trim(),
      category: v.category,
      maxScore: Number(v.maxScore),
    });
  }
}
