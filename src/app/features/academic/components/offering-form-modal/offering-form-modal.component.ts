import { Component, OnInit, inject, input, output, signal } from '@angular/core';
import { FormField, FormRoot, disabled, form, min, required } from '@angular/forms/signals';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { DynamicValidatorMessage } from '../../../../shared/dynamic-signal-error/dynamic-error-message.directive';
import { DisableWhenArchivedDirective } from '../../../../shared/disable-when-archived/disable-when-archived.directive';
import { multipleOf } from '../../../../shared/signal-forms/multiple-of';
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
  imports: [FormField, FormRoot, TranslatePipe, DynamicValidatorMessage, DisableWhenArchivedDirective],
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

  readonly closed = output<void>();
  readonly submitted = output<OfferingFormValue>();

  private readonly isEditing = signal(false);

  private readonly model = signal<OfferingFormValue>({
    courseId: '',
    termId: '',
    leadInstructorId: '',
    yearWorkMaxScore: 20,
  });

  readonly offeringForm = form(
    this.model,
    (p) => {
      required(p.courseId);
      required(p.termId);
      required(p.leadInstructorId);
      required(p.yearWorkMaxScore);
      min(p.yearWorkMaxScore, 0.5);
      multipleOf(p.yearWorkMaxScore, 0.5);
      // The term is fixed to the global selection; course/term are fixed on edit.
      disabled(p.termId);
      disabled(p.courseId, { when: () => this.isEditing() });
    },
    {
      submission: {
        action: async () => {
          // Read from the model: disabled fields are fixed values the parent needs.
          this.submitted.emit({ ...this.model() });
          return undefined;
        },
      },
    },
  );

  ngOnInit(): void {
    const editing = this.editing();
    if (editing) {
      // Backend update supports instructor + score only; course/term are fixed.
      this.isEditing.set(true);
      this.model.set({
        courseId: editing.courseId,
        termId: editing.termId,
        leadInstructorId: editing.leadInstructorId,
        yearWorkMaxScore: editing.yearWorkMaxScore,
      });
    } else {
      // The term is fixed to the global selection.
      this.model.update((m) => ({ ...m, termId: this.defaultTermId() }));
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
}
