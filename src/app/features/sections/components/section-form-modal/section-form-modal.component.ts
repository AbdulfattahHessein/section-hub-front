import { Component, OnInit, inject, input, output, signal } from '@angular/core';
import { FormField, FormRoot, form, maxLength, min, required } from '@angular/forms/signals';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { DynamicValidatorMessage } from '../../../../shared/dynamic-signal-error/dynamic-error-message.directive';
import { DisableWhenArchivedDirective } from '../../../../shared/disable-when-archived/disable-when-archived.directive';
import { OfferingOption } from '../../../../core/lookup/lookup.service';
import { TermType } from '../../../academic/models/academic.models';
import { Section } from '../../models/section.models';

export interface SectionFormValue {
  courseOfferingId: string;
  sectionNumber: string;
  maxCapacity: number;
}

@Component({
  selector: 'app-section-form-modal',

  imports: [
    FormField,
    FormRoot,
    TranslatePipe,
    DynamicValidatorMessage,
    DisableWhenArchivedDirective,
  ],
  templateUrl: './section-form-modal.component.html',
})
export class SectionFormModalComponent implements OnInit {
  private readonly translate = inject(TranslateService);

  readonly offerings = input.required<OfferingOption[]>();
  readonly defaultOfferingId = input<string>('');
  readonly editing = input<Section | null>(null);
  readonly saving = input<boolean>(false);

  readonly closed = output<void>();
  readonly submitted = output<SectionFormValue>();

  private readonly model = signal<SectionFormValue>({
    courseOfferingId: '',
    sectionNumber: '',
    maxCapacity: 30,
  });

  readonly sectionForm = form(
    this.model,
    (p) => {
      required(p.courseOfferingId);
      required(p.sectionNumber);
      maxLength(p.sectionNumber, 16);
      required(p.maxCapacity);
      min(p.maxCapacity, 1);
    },
    {
      submission: {
        action: async () => {
          // Offering has no select in edit mode; read from the model to include it.
          this.submitted.emit({ ...this.model() });
          return undefined;
        },
      },
    },
  );

  ngOnInit(): void {
    const editing = this.editing();
    if (editing) {
      // Offering is fixed after creation (rendered read-only, no select).
      this.model.set({
        courseOfferingId: editing.courseOfferingId,
        sectionNumber: editing.sectionNumber,
        maxCapacity: editing.maxCapacity,
      });
    } else {
      this.model.update((m) => ({ ...m, courseOfferingId: this.defaultOfferingId() }));
    }
  }

  offeringLabel(o: OfferingOption): string {
    const term =
      o.termType === TermType.Fall
        ? this.translate.instant('academic.fall')
        : o.termType === TermType.Spring
          ? this.translate.instant('academic.spring')
          : this.translate.instant('academic.summer');
    return `${o.courseCode} ${o.courseTitle} — ${o.academicYearName} (${term})`;
  }
}
