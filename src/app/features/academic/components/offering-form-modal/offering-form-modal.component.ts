import { Component, OnInit, computed, inject, input, output, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { FormField, FormRoot, disabled, form, min, required } from '@angular/forms/signals';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Dialog } from '@openng/optimus-ui/dialog';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Select } from '@openng/optimus-ui/select';
import { CourseOption, PersonOption, TermOption } from '../../../../core/lookup/lookup.service';
import { DynamicValidatorMessage } from '../../../../shared/dynamic-signal-error/dynamic-error-message.directive';
import { multipleOf } from '../../../../shared/signal-forms/multiple-of';
import { TermType } from '../../../../shared/models/academic.enums';
import { Offering } from '../../models/academic.models';

export interface OfferingFormValue {
  courseId: string;
  termId: string;
  leadInstructorId: string;
  yearWorkMaxScore: number;
}

interface OfferingFormModel {
  courseId: string | null;
  termId: string | null;
  leadInstructorId: string | null;
  yearWorkMaxScore: number;
}

const TERM_KEYS: Record<number, string> = {
  [TermType.Fall]: 'academic.fall',
  [TermType.Spring]: 'academic.spring',
  [TermType.Summer]: 'academic.summer',
};

@Component({
  selector: 'app-offering-form-modal',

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
  ],
  templateUrl: './offering-form-modal.component.html',
})
export class OfferingFormModalComponent implements OnInit {
  private readonly translate = inject(TranslateService);

  /** Labels are resolved with `instant`, so re-run when a file lands. */
  private readonly langChanged = toSignal(this.translate.onLangChange, { initialValue: null });

  readonly courses = input.required<CourseOption[]>();
  readonly terms = input.required<TermOption[]>();
  readonly instructors = input.required<PersonOption[]>();
  readonly defaultTermId = input<string>('');
  readonly editing = input<Offering | null>(null);
  readonly saving = input<boolean>(false);

  readonly closed = output<void>();
  readonly submitted = output<OfferingFormValue>();

  protected readonly isEditing = computed(() => !!this.editing());

  protected readonly courseOptions = computed(() =>
    this.courses().map((c) => ({ value: c.id, label: `${c.code} — ${c.title}` })),
  );

  protected readonly termOptions = computed(() => {
    this.langChanged();
    return this.terms().map((t) => ({
      value: t.id,
      label: this.translate.instant(TERM_KEYS[t.termType] ?? 'academic.term'),
    }));
  });

  protected readonly instructorOptions = computed(() =>
    this.instructors().map((i) => ({ value: i.id, label: `${i.name} (${i.email})` })),
  );

  private readonly model = signal<OfferingFormModel>({
    courseId: null,
    termId: null,
    leadInstructorId: null,
    yearWorkMaxScore: 20,
  });

  /** Optimus' selects are bound to plain values, not to a form field. */
  protected readonly courseId = computed(() => this.model().courseId);
  protected readonly termId = computed(() => this.model().termId);
  protected readonly leadInstructorId = computed(() => this.model().leadInstructorId);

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
            yearWorkMaxScore: Number(v.yearWorkMaxScore),
          });
          return undefined;
        },
      },
    },
  );

  ngOnInit() {
    const editing = this.editing();
    if (editing) {
      // Backend update supports instructor + score only; course/term are fixed.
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

  protected setCourse(value: string | null) {
    this.model.update((m) => ({ ...m, courseId: value }));
  }

  protected setTerm(value: string | null) {
    this.model.update((m) => ({ ...m, termId: value }));
  }

  protected setInstructor(value: string | null) {
    this.model.update((m) => ({ ...m, leadInstructorId: value }));
  }

  protected onVisibleChange(visible: boolean) {
    if (!visible) this.closed.emit();
  }
}
