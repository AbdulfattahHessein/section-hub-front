import { Component, OnInit, computed, input, output, signal } from '@angular/core';
import { FormField, FormRoot, form, maxLength, min, required } from '@angular/forms/signals';
import { TranslatePipe } from '@ngx-translate/core';
import { OfferingOption } from '../../../../core/lookup/lookup.service';
import { DisableWhenArchivedDirective } from '../../../../shared/disable-when-archived/disable-when-archived.directive';
import { DynamicValidatorMessage } from '../../../../shared/dynamic-signal-error/dynamic-error-message.directive';
import { SelectComponent } from '../../../../shared/select/select.component';
import { offeringSelectOption } from '../../../../shared/utils/academic-options';
import { Section } from '../../models/section.models';
import { ModalComponent } from '../../../../shared/modal/modal.component';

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
    SelectComponent,
    ModalComponent,
  ],
  templateUrl: './section-form-modal.component.html',
})
export class SectionFormModalComponent implements OnInit {
  readonly offerings = input.required<OfferingOption[]>();
  readonly defaultOfferingId = input<string>('');
  readonly editing = input<Section | null>(null);
  readonly saving = input<boolean>(false);

  readonly closed = output<void>();
  readonly submitted = output<SectionFormValue>();

  private readonly model = signal<{
    courseOfferingId: string | null;
    sectionNumber: string;
    maxCapacity: number;
  }>({
    courseOfferingId: null,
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
          const v = this.model();
          this.submitted.emit({ ...v, courseOfferingId: v.courseOfferingId ?? '' });
          return undefined;
        },
      },
    },
  );

  readonly offeringOptions = computed(() => this.offerings().map(offeringSelectOption));

  ngOnInit() {
    const editing = this.editing();
    if (editing) {
      // Offering is fixed after creation (rendered read-only, no select).
      this.model.set({
        courseOfferingId: editing.courseOfferingId,
        sectionNumber: editing.sectionNumber,
        maxCapacity: editing.maxCapacity,
      });
    } else {
      this.model.update((m) => ({ ...m, courseOfferingId: this.defaultOfferingId() || null }));
    }
  }
}
