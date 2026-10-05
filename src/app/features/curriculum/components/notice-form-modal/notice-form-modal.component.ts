import { Component, OnInit, input, output } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { TranslatePipe } from '@ngx-translate/core';
import { DynamicValidatorMessage } from '../../../../shared/dynamic-error/core/dynamic-validator-message.directive';
import { SectionOption } from '../../../../core/lookup/lookup.service';
import { SectionNotice } from '../../models/curriculum.models';

export interface NoticeFormValue {
  sectionIds: string[];
  content: string;
}

@Component({
  selector: 'app-notice-form-modal',
  standalone: true,
  imports: [ReactiveFormsModule, TranslatePipe, DynamicValidatorMessage],
  templateUrl: './notice-form-modal.component.html',
})
export class NoticeFormModalComponent implements OnInit {
  readonly sections = input.required<SectionOption[]>();
  readonly editing = input<SectionNotice | null>(null);
  readonly saving = input<boolean>(false);
  readonly formError = input<string | null>(null);

  readonly closed = output<void>();
  readonly submitted = output<NoticeFormValue>();

  readonly form = new FormGroup({
    sectionIds: new FormControl<string[]>([], {
      nonNullable: true,
      validators: [Validators.required],
    }),
    content: new FormControl<string>('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(2000)],
    }),
  });

  ngOnInit(): void {
    const editing = this.editing();
    if (editing) {
      this.form.reset({ sectionIds: [editing.sectionId], content: editing.content });
      this.form.controls.sectionIds.disable();
    }
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    this.submitted.emit({ sectionIds: v.sectionIds, content: v.content.trim() });
  }
}
