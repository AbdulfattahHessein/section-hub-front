import { Component, OnInit, input, output, signal } from '@angular/core';
import { FormField, FormRoot, form, max, maxLength, min, required } from '@angular/forms/signals';
import { TranslatePipe } from '@ngx-translate/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Dialog } from '@openng/optimus-ui/dialog';
import { InputText } from '@openng/optimus-ui/inputtext';
import { DynamicValidatorMessage } from '../../../../shared/dynamic-signal-error/dynamic-error-message.directive';
import { Course } from '../../models/academic.models';

export interface CourseFormValue {
  code: string;
  title: string;
  department: string;
  academicLevel: number;
}

@Component({
  selector: 'app-course-form-modal',

  imports: [
    FormField,
    FormRoot,
    TranslatePipe,
    ButtonDirective,
    Dialog,
    InputText,
    DynamicValidatorMessage,
  ],
  templateUrl: './course-form-modal.component.html',
})
export class CourseFormModalComponent implements OnInit {
  readonly editing = input<Course | null>(null);
  readonly saving = input<boolean>(false);

  readonly closed = output<void>();
  readonly submitted = output<CourseFormValue>();

  private readonly model = signal<CourseFormValue>({
    code: '',
    title: '',
    department: '',
    academicLevel: 1,
  });

  readonly courseForm = form(
    this.model,
    (p) => {
      required(p.code);
      maxLength(p.code, 32);
      required(p.title);
      maxLength(p.title, 256);
      required(p.department);
      maxLength(p.department, 128);
      required(p.academicLevel);
      min(p.academicLevel, 1);
      max(p.academicLevel, 7);
    },
    {
      submission: {
        action: async (f) => {
          this.submitted.emit({ ...f().value() });
          return undefined;
        },
      },
    },
  );

  ngOnInit() {
    const editing = this.editing();
    if (editing) {
      this.model.set({
        code: editing.code,
        title: editing.title,
        department: editing.department,
        academicLevel: editing.academicLevel,
      });
    }
  }

  protected onVisibleChange(visible: boolean) {
    if (!visible) this.closed.emit();
  }
}
