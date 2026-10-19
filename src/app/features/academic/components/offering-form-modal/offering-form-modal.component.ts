import { Component, OnInit, computed, input, output, signal } from '@angular/core';
import { FormField, FormRoot, disabled, form, min, required } from '@angular/forms/signals';
import { TranslatePipe } from '@ngx-translate/core';
import { CourseOption, PersonOption, TermOption } from '../../../../core/lookup/lookup.service';
import { DisableWhenArchivedDirective } from '../../../../shared/disable-when-archived/disable-when-archived.directive';
import { DynamicValidatorMessage } from '../../../../shared/dynamic-signal-error/dynamic-error-message.directive';
import { SelectComponent } from '../../../../shared/select/select.component';
import { multipleOf } from '../../../../shared/signal-forms/multiple-of';
import { Offering } from '../../models/academic.models';
import { termSelectOption } from '../../../../shared/utils/academic-options';
import { ModalComponent } from '../../../../shared/modal/modal.component';

export interface OfferingFormValue {
  courseId: string;
  termId: string;
  leadInstructorId: string;
  yearWorkMaxScore: number;
}

@Component({
  selector: 'app-offering-form-modal',

  imports: [
    FormField,
    FormRoot,
    TranslatePipe,
    DynamicValidatorMessage,
    DisableWhenArchivedDirective,
    SelectComponent,
    ModalComponent,
  ],
  templateUrl: './offering-form-modal.component.html',
})
export class OfferingFormModalComponent implements OnInit {
  readonly courses = input.required<CourseOption[]>();
  readonly terms = input.required<TermOption[]>();
  readonly instructors = input.required<PersonOption[]>();
  readonly defaultTermId = input<string>('');
  readonly editing = input<Offering | null>(null);
  readonly saving = input<boolean>(false);

  readonly closed = output<void>();
  readonly submitted = output<OfferingFormValue>();

  private readonly isEditing = signal(false);

  private readonly model = signal<{
    courseId: string | null;
    termId: string | null;
    leadInstructorId: string | null;
    yearWorkMaxScore: number;
  }>({
    courseId: null,
    termId: null,
    leadInstructorId: null,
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
          const v = this.model();
          this.submitted.emit({
            courseId: v.courseId ?? '',
            termId: v.termId ?? '',
            leadInstructorId: v.leadInstructorId ?? '',
            yearWorkMaxScore: v.yearWorkMaxScore,
          });
          return undefined;
        },
      },
    },
  );

  readonly courseOptions = computed(() =>
    this.courses().map((c) => ({ value: c.id, label: `${c.code} — ${c.title}` })),
  );

  readonly termOptions = computed(() => this.terms().map(termSelectOption));

  readonly instructorOptions = computed(() =>
    this.instructors().map((i) => ({ value: i.id, label: `${i.name} (${i.email})` })),
  );

  ngOnInit() {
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
      this.model.update((m) => ({ ...m, termId: this.defaultTermId() || null }));
    }
  }
}
