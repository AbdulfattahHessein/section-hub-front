import { Component, OnInit, input, output, signal } from '@angular/core';
import {
  FormField,
  FormRoot,
  disabled,
  form,
  maxLength,
  required,
  validate,
} from '@angular/forms/signals';
import { TranslatePipe } from '@ngx-translate/core';
import { SectionOption } from '../../../../core/lookup/lookup.service';
import { DisableWhenArchivedDirective } from '../../../../shared/disable-when-archived/disable-when-archived.directive';
import { DynamicValidatorMessage } from '../../../../shared/dynamic-signal-error/dynamic-error-message.directive';
import { InputErrorComponent } from '../../../../shared/dynamic-signal-error/input-error/input-error.component';
import { SectionNotice } from '../../models/curriculum.models';
import { ModalComponent } from '../../../../shared/modal/modal.component';

export interface NoticeFormValue {
  sectionIds: string[];
  content: string;
}

@Component({
  selector: 'app-notice-form-modal',

  imports: [
    FormField,
    FormRoot,
    TranslatePipe,
    DynamicValidatorMessage,
    DisableWhenArchivedDirective,
    InputErrorComponent,
    ModalComponent,
  ],
  templateUrl: './notice-form-modal.component.html',
})
export class NoticeFormModalComponent implements OnInit {
  readonly sections = input.required<SectionOption[]>();
  readonly editing = input<SectionNotice | null>(null);
  readonly saving = input<boolean>(false);

  readonly closed = output<void>();
  readonly submitted = output<NoticeFormValue>();

  protected readonly isEditing = signal(false);

  private readonly model = signal<NoticeFormValue>({ sectionIds: [], content: '' });

  readonly noticeForm = form(
    this.model,
    (p) => {
      // `required` ignores empty arrays; check length explicitly.
      validate(p.sectionIds, ({ value }) =>
        value().length === 0 ? { kind: 'required' } : undefined,
      );
      required(p.content);
      maxLength(p.content, 2000);
      disabled(p.sectionIds, { when: () => this.isEditing() });
    },
    {
      submission: {
        action: async () => {
          const v = this.model();
          this.submitted.emit({ sectionIds: [...v.sectionIds], content: v.content.trim() });
          return undefined;
        },
      },
    },
  );

  ngOnInit() {
    const editing = this.editing();
    if (editing) {
      this.isEditing.set(true);
      this.model.set({ sectionIds: [editing.sectionId], content: editing.content });
    }
  }

  isSelected(id: string) {
    return this.model().sectionIds.includes(id);
  }

  toggle(id: string) {
    if (this.isEditing()) return;
    this.model.update((m) => ({
      ...m,
      sectionIds: m.sectionIds.includes(id)
        ? m.sectionIds.filter((x) => x !== id)
        : [...m.sectionIds, id],
    }));
  }
}
