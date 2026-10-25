import { Component, OnInit, computed, inject, input, output, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import {
  FormField,
  FormRoot,
  disabled,
  form,
  maxLength,
  min,
  required,
} from '@angular/forms/signals';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Dialog } from '@openng/optimus-ui/dialog';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Select } from '@openng/optimus-ui/select';
import { WeekOption } from '../../../../core/lookup/lookup.service';
import { DisableWhenArchivedDirective } from '../../../../shared/disable-when-archived/disable-when-archived.directive';
import { DynamicValidatorMessage } from '../../../../shared/dynamic-signal-error/dynamic-error-message.directive';
import { multipleOf } from '../../../../shared/signal-forms/multiple-of';
import { AssessmentItem } from '../../models/grading.models';
import { AssessmentCategory } from '../../../../shared/models/grading.enums';

export interface ItemFormValue {
  courseOfferingId: string;
  curriculumWeekId: string | null;
  title: string;
  category: AssessmentCategory;
  maxScore: number;
}

interface ItemFormModel {
  courseOfferingId: string;
  curriculumWeekId: string | null;
  title: string;
  category: AssessmentCategory;
  maxScore: number;
}

@Component({
  selector: 'app-item-form-modal',

  imports: [
    FormField,
    FormRoot,
    FormsModule,
    TranslatePipe,
    ButtonDirective,
    Dialog,
    InputText,
    Select,
    DynamicValidatorMessage,
    DisableWhenArchivedDirective,
  ],
  templateUrl: './item-form-modal.component.html',
})
export class ItemFormModalComponent implements OnInit {
  private readonly translate = inject(TranslateService);

  readonly weeks = input.required<WeekOption[]>();
  readonly defaultOfferingId = input<string>('');
  readonly editing = input<AssessmentItem | null>(null);
  readonly saving = input<boolean>(false);

  readonly closed = output<void>();
  readonly submitted = output<ItemFormValue>();

  /** Labels are resolved with `instant`, so re-run when a file lands. */
  private readonly langChanged = toSignal(this.translate.onLangChange, { initialValue: null });

  protected readonly categoryOptions = computed(() => {
    this.langChanged();
    return [
      { value: AssessmentCategory.Quiz, label: this.translate.instant('grading.quiz') },
      { value: AssessmentCategory.LabTask, label: this.translate.instant('grading.labTask') },
      { value: AssessmentCategory.Project, label: this.translate.instant('grading.project') },
      { value: AssessmentCategory.Oral, label: this.translate.instant('grading.oral') },
    ];
  });

  protected readonly weekOptions = computed(() =>
    this.weeks().map((w) => ({ value: w.id, label: `${w.weekNumber} — ${w.title}` })),
  );

  protected readonly isEditing = signal(false);

  protected readonly model = signal<ItemFormModel>({
    courseOfferingId: '',
    curriculumWeekId: null,
    title: '',
    category: AssessmentCategory.Quiz,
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
            curriculumWeekId: v.curriculumWeekId,
            title: v.title.trim(),
            category: v.category,
            maxScore: Number(v.maxScore),
          });
          return undefined;
        },
      },
    },
  );

  ngOnInit() {
    const editing = this.editing();
    if (editing) {
      // Backend update supports title + maxScore only.
      this.isEditing.set(true);
      this.model.set({
        courseOfferingId: editing.courseOfferingId,
        curriculumWeekId: editing.curriculumWeekId ?? null,
        title: editing.title,
        category: editing.category,
        maxScore: editing.maxScore,
      });
    } else {
      this.model.set({
        courseOfferingId: this.defaultOfferingId(),
        curriculumWeekId: null,
        title: '',
        category: AssessmentCategory.Quiz,
        maxScore: 10,
      });
    }
  }

  protected setCategory(category: AssessmentCategory) {
    this.model.update((m) => ({ ...m, category }));
  }

  protected setWeek(curriculumWeekId: string | null) {
    this.model.update((m) => ({ ...m, curriculumWeekId }));
  }

  protected onVisibleChange(visible: boolean) {
    if (!visible) this.closed.emit();
  }
}
