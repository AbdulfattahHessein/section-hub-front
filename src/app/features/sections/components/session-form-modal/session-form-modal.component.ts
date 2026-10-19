import { Component, computed, input, output, signal } from '@angular/core';
import { FormField, FormRoot, form, min, required } from '@angular/forms/signals';
import { TranslatePipe } from '@ngx-translate/core';
import { DynamicValidatorMessage } from '../../../../shared/dynamic-signal-error/dynamic-error-message.directive';
import { DisableWhenArchivedDirective } from '../../../../shared/disable-when-archived/disable-when-archived.directive';
import { SelectComponent } from '../../../../shared/select/select.component';
import { timeRange } from '../../../../shared/signal-forms/time-range';
import { VenueOption } from '../../../../core/lookup/lookup.service';
import { ModalComponent } from '../../../../shared/modal/modal.component';

export interface SessionFormValue {
  weekNumber: number;
  date: string;
  venueId: string | null;
  startTime: string | null;
  endTime: string | null;
}

@Component({
  selector: 'app-session-form-modal',

  imports: [
    FormField,
    FormRoot,
    TranslatePipe,
    DynamicValidatorMessage,
    DisableWhenArchivedDirective,
    SelectComponent,
    ModalComponent,
  ],
  templateUrl: './session-form-modal.component.html',
})
export class SessionFormModalComponent {
  readonly venues = input.required<VenueOption[]>();
  readonly saving = input<boolean>(false);

  readonly closed = output<void>();
  readonly submitted = output<SessionFormValue>();

  readonly venueOptions = computed(() =>
    this.venues().map((v) => ({ value: v.id, label: v.name })),
  );

  private readonly model = signal<{
    weekNumber: number;
    date: string;
    venueId: string | null;
    startTime: string;
    endTime: string;
  }>({
    weekNumber: 1,
    date: '',
    venueId: null,
    startTime: '',
    endTime: '',
  });

  readonly sessionForm = form(
    this.model,
    (p) => {
      required(p.weekNumber);
      min(p.weekNumber, 1);
      required(p.date);
      timeRange(p.startTime, p.endTime);
    },
    {
      submission: {
        action: async () => {
          const v = this.model();
          this.submitted.emit({
            weekNumber: v.weekNumber,
            date: v.date,
            venueId: v.venueId ?? null,
            startTime: v.startTime || null,
            endTime: v.endTime || null,
          });
          return undefined;
        },
      },
    },
  );
}
