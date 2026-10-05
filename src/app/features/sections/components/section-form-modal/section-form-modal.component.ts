import { Component, OnInit, inject, input, output } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { DynamicValidatorMessage } from '../../../../shared/dynamic-error/core/dynamic-validator-message.directive';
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
  standalone: true,
  imports: [ReactiveFormsModule, TranslatePipe, DynamicValidatorMessage],
  templateUrl: './section-form-modal.component.html',
})
export class SectionFormModalComponent implements OnInit {
  private readonly translate = inject(TranslateService);

  readonly offerings = input.required<OfferingOption[]>();
  readonly defaultOfferingId = input<string>('');
  readonly editing = input<Section | null>(null);
  readonly saving = input<boolean>(false);
  readonly formError = input<string | null>(null);

  readonly closed = output<void>();
  readonly submitted = output<SectionFormValue>();

  readonly form = new FormGroup({
    courseOfferingId: new FormControl<string>('', {
      nonNullable: true,
      validators: [Validators.required],
    }),
    sectionNumber: new FormControl<string>('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(16)],
    }),
    maxCapacity: new FormControl<number>(30, {
      nonNullable: true,
      validators: [Validators.required, Validators.min(1)],
    }),
  });

  ngOnInit(): void {
    const editing = this.editing();
    if (editing) {
      this.form.reset({
        courseOfferingId: editing.courseOfferingId,
        sectionNumber: editing.sectionNumber,
        maxCapacity: editing.maxCapacity,
      });
      // Offering is fixed after creation.
      this.form.controls.courseOfferingId.disable();
    } else {
      this.form.reset({
        courseOfferingId: this.defaultOfferingId(),
        sectionNumber: '',
        maxCapacity: 30,
      });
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

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.submitted.emit(this.form.getRawValue());
  }
}
