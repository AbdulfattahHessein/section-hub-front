import { Component, OnInit, computed, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { FormField, FormRoot, form, maxLength, min, required } from '@angular/forms/signals';
import { TranslatePipe } from '@ngx-translate/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Dialog } from '@openng/optimus-ui/dialog';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Select } from '@openng/optimus-ui/select';
import { OfferingOption } from '../../../../core/lookup/lookup.service';
import { DisableWhenArchivedDirective } from '../../../../shared/disable-when-archived/disable-when-archived.directive';
import { DynamicValidatorMessage } from '../../../../shared/dynamic-signal-error/dynamic-error-message.directive';
import { Section } from '../../models/section.models';

export interface SectionFormValue {
  courseOfferingId: string;
  sectionNumber: string;
  maxCapacity: number;
}

/**
 * Create/edit dialog. Optimus' dialog owns the mask, focus trap and Escape
 * handling; the page decides when it exists (`@if`). The offering is fixed
 * after creation, so it is only pickable while creating.
 */
@Component({
  selector: 'app-section-form-modal',

  imports: [
    FormField,
    FormRoot,
    FormsModule,
    TranslatePipe,
    ButtonDirective,
    Dialog,
    InputText,
    Select,
    DisableWhenArchivedDirective,
    DynamicValidatorMessage,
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

  protected readonly isEditing = computed(() => !!this.editing());

  private readonly model = signal<{
    courseOfferingId: string | null;
    sectionNumber: string;
    maxCapacity: number;
  }>({
    courseOfferingId: null,
    sectionNumber: '',
    maxCapacity: 30,
  });

  /** Optimus' select is bound to a plain value, not to a form field. */
  protected readonly courseOfferingId = computed(() => this.model().courseOfferingId);

  protected readonly offeringOptions = computed(() =>
    this.offerings().map((o) => ({ value: o.id, label: `${o.courseCode} ${o.courseTitle}` })),
  );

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

  protected setOffering(value: string | null) {
    this.model.update((m) => ({ ...m, courseOfferingId: value }));
  }

  protected onVisibleChange(visible: boolean) {
    if (!visible) this.closed.emit();
  }
}
