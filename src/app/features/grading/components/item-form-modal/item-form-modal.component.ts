import { Component, OnInit, input, output, signal } from '@angular/core';
import {
  FormField,
  FormRoot,
  disabled,
  form,
  maxLength,
  min,
  required,
} from '@angular/forms/signals';
import { TranslatePipe } from '@ngx-translate/core';
import { DynamicValidatorMessage } from '../../../../shared/dynamic-signal-error/dynamic-error-message.directive';
import { DisableWhenArchivedDirective } from '../../../../shared/disable-when-archived/disable-when-archived.directive';
import { multipleOf } from '../../../../shared/signal-forms/multiple-of';
import { WeekOption } from '../../../../core/lookup/lookup.service';
import { AssessmentCategory, AssessmentItem } from '../../models/grading.models';

export interface ItemFormValue {
  courseOfferingId: string;
  curriculumWeekId: string | null;
  title: string;
  category: AssessmentCategory;
  maxScore: number;
}

// Native <select> values are strings; category is numeric and converted on submit.
interface ItemFormModel {
  courseOfferingId: string;
  curriculumWeekId: string;
  title: string;
  category: string;
  maxScore: number;
}

@Component({
  selector: 'app-item-form-modal',

  imports: [
    FormField,
    FormRoot,
    TranslatePipe,
    DynamicValidatorMessage,
    DisableWhenArchivedDirective,
  ],
  templateUrl: './item-form-modal.component.html',
})
export class ItemFormModalComponent implements OnInit {
  readonly weeks = input.required<WeekOption[]>();
  readonly defaultOfferingId = input<string>('');
  readonly editing = input<AssessmentItem | null>(null);
  readonly saving = input<boolean>(false);

  readonly closed = output<void>();
  readonly submitted = output<ItemFormValue>();

  protected readonly categories = [
    AssessmentCategory.Quiz,
    AssessmentCategory.LabTask,
    AssessmentCategory.Project,
    AssessmentCategory.Oral,
  ];

  private readonly isEditing = signal(false);

  private readonly model = signal<ItemFormModel>({
    courseOfferingId: '',
    curriculumWeekId: '',
    title: '',
    category: String(AssessmentCategory.Quiz),
    maxScore: 10,
  });

  readonly itemForm = form(
    this.model,
    (p) => {
      required(p.courseOfferingId);
      required(p.title);
      maxLength(p.title, 256);
      required(p.maxScore);
      min(p.maxScore, 0.5);
      multipleOf(p.maxScore, 0.5);
      // Offering has no input (fixed context); category is fixed on edit.
      disabled(p.courseOfferingId);
      disabled(p.category, { when: () => this.isEditing() });
    },
    {
      submission: {
        action: async () => {
          const v = this.model();
          this.submitted.emit({
            courseOfferingId: v.courseOfferingId,
            curriculumWeekId: v.curriculumWeekId || null,
            title: v.title.trim(),
            category: Number(v.category) as AssessmentCategory,
            maxScore: Number(v.maxScore),
          });
          return undefined;
        },
      },
    },
  );

  ngOnInit(): void {
    const editing = this.editing();
    if (editing) {
      // Backend update supports title + maxScore only.
      this.isEditing.set(true);
      this.model.set({
        courseOfferingId: editing.courseOfferingId,
        curriculumWeekId: editing.curriculumWeekId ?? '',
        title: editing.title,
        category: String(editing.category),
        maxScore: editing.maxScore,
      });
    } else {
      this.model.set({
        courseOfferingId: this.defaultOfferingId(),
        curriculumWeekId: '',
        title: '',
        category: String(AssessmentCategory.Quiz),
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
}
