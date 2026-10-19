import { Component, computed, input, output, signal } from '@angular/core';
import { FormField, FormRoot, form, maxLength, required } from '@angular/forms/signals';
import { TranslatePipe } from '@ngx-translate/core';
import { DynamicValidatorMessage } from '../../../../shared/dynamic-signal-error/dynamic-error-message.directive';
import { DisableWhenArchivedDirective } from '../../../../shared/disable-when-archived/disable-when-archived.directive';
import { SelectComponent } from '../../../../shared/select/select.component';
import { PersonOption } from '../../../../core/lookup/lookup.service';
import { Session } from '../../models/section.models';
import { ModalComponent } from '../../../../shared/modal/modal.component';

export interface SubstituteFormValue {
  taId: string;
  changeReason: string;
}

@Component({
  selector: 'app-substitute-modal',

  imports: [
    FormField,
    FormRoot,
    TranslatePipe,
    DynamicValidatorMessage,
    DisableWhenArchivedDirective,
    SelectComponent,
    ModalComponent,
  ],
  templateUrl: './substitute-modal.component.html',
})
export class SubstituteModalComponent {
  readonly target = input.required<Session>();
  readonly tas = input.required<PersonOption[]>();
  readonly saving = input<boolean>(false);

  readonly closed = output<void>();
  readonly submitted = output<SubstituteFormValue>();

  private readonly model = signal<{ taId: string | null; changeReason: string }>({
    taId: null,
    changeReason: '',
  });

  readonly taOptions = computed(() =>
    this.tas().map((t) => ({ value: t.id, label: `${t.name} (${t.email})` })),
  );

  readonly substituteForm = form(
    this.model,
    (p) => {
      required(p.taId);
      required(p.changeReason);
      maxLength(p.changeReason, 500);
    },
    {
      submission: {
        action: async (f) => {
          const v = f().value();
          this.submitted.emit({ taId: v.taId ?? '', changeReason: v.changeReason.trim() });
          return undefined;
        },
      },
    },
  );
}
