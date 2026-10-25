import { Component, computed, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { FormField, FormRoot, form, maxLength, required } from '@angular/forms/signals';
import { TranslatePipe } from '@ngx-translate/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Dialog } from '@openng/optimus-ui/dialog';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Select } from '@openng/optimus-ui/select';
import { PersonOption } from '../../../../core/lookup/lookup.service';
import { DisableWhenArchivedDirective } from '../../../../shared/disable-when-archived/disable-when-archived.directive';
import { DynamicValidatorMessage } from '../../../../shared/dynamic-signal-error/dynamic-error-message.directive';
import { Session } from '../../models/section.models';

export interface SubstituteFormValue {
  taId: string;
  changeReason: string;
}

/** Hand one session to another TA without touching the section's own staff. */
@Component({
  selector: 'app-substitute-modal',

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

  /** Optimus' select is bound to a plain value, not to a form field. */
  protected readonly taId = computed(() => this.model().taId);

  protected readonly taOptions = computed(() =>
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
        action: async () => {
          const v = this.model();
          this.submitted.emit({ taId: v.taId ?? '', changeReason: v.changeReason.trim() });
          return undefined;
        },
      },
    },
  );

  protected setTa(value: string | null) {
    this.model.update((m) => ({ ...m, taId: value }));
  }

  protected onVisibleChange(visible: boolean) {
    if (!visible) this.closed.emit();
  }
}
