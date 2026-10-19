import { Component, computed, input, output, signal } from '@angular/core';
import { FormField, FormRoot, form, required } from '@angular/forms/signals';
import { TranslatePipe } from '@ngx-translate/core';
import { DynamicValidatorMessage } from '../../../../shared/dynamic-signal-error/dynamic-error-message.directive';
import { DisableWhenArchivedDirective } from '../../../../shared/disable-when-archived/disable-when-archived.directive';
import { SelectComponent } from '../../../../shared/select/select.component';
import { PersonOption } from '../../../../core/lookup/lookup.service';
import { ModalComponent } from '../../../../shared/modal/modal.component';

interface GuestFormModel {
  studentId: string | null;
}

@Component({
  selector: 'app-guest-modal',

  imports: [
    FormField,
    FormRoot,
    TranslatePipe,
    DynamicValidatorMessage,
    DisableWhenArchivedDirective,
    SelectComponent,
    ModalComponent,
  ],
  templateUrl: './guest-modal.component.html',
})
export class GuestModalComponent {
  readonly students = input.required<PersonOption[]>();
  readonly saving = input<boolean>(false);

  readonly closed = output<void>();
  readonly submitted = output<string>();

  private readonly model = signal<GuestFormModel>({ studentId: null });

  readonly studentOptions = computed(() =>
    this.students().map((s) => ({ value: s.id, label: `${s.name} (${s.email})` })),
  );

  readonly guestForm = form(
    this.model,
    (p) => {
      required(p.studentId);
    },
    {
      submission: {
        action: async (f) => {
          this.submitted.emit(f().value().studentId ?? '');
          return undefined;
        },
      },
    },
  );
}
