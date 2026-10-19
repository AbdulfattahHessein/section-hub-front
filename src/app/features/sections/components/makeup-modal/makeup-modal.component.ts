import { Component, computed, input, output, signal } from '@angular/core';
import { FormField, FormRoot, form, maxLength, min, required } from '@angular/forms/signals';
import { TranslatePipe } from '@ngx-translate/core';
import { DynamicValidatorMessage } from '../../../../shared/dynamic-signal-error/dynamic-error-message.directive';
import { DisableWhenArchivedDirective } from '../../../../shared/disable-when-archived/disable-when-archived.directive';
import { SelectComponent } from '../../../../shared/select/select.component';
import { timeRange } from '../../../../shared/signal-forms/time-range';
import { VenueOption } from '../../../../core/lookup/lookup.service';
import { ModalComponent } from '../../../../shared/modal/modal.component';

export interface MakeupFormValue {
  weekNumber: number;
  venueId: string;
  date: string;
  startTime: string;
  endTime: string;
  changeReason: string;
}

@Component({
  selector: 'app-makeup-modal',

  imports: [
    FormField,
    FormRoot,
    TranslatePipe,
    DynamicValidatorMessage,
    DisableWhenArchivedDirective,
    SelectComponent,
    ModalComponent,
  ],
  templateUrl: './makeup-modal.component.html',
})
export class MakeupModalComponent {
  readonly venues = input.required<VenueOption[]>();
  readonly saving = input<boolean>(false);

  readonly closed = output<void>();
  readonly submitted = output<MakeupFormValue>();

  readonly venueOptions = computed(() =>
    this.venues().map((v) => ({ value: v.id, label: v.name })),
  );

  private readonly model = signal<{
    weekNumber: number;
    venueId: string | null;
    date: string;
    startTime: string;
    endTime: string;
    changeReason: string;
  }>({
    weekNumber: 1,
    venueId: null,
    date: '',
    startTime: '10:00',
    endTime: '12:00',
    changeReason: '',
  });

  readonly makeupForm = form(
    this.model,
    (p) => {
      required(p.weekNumber);
      min(p.weekNumber, 1);
      required(p.venueId);
      required(p.date);
      required(p.startTime);
      required(p.endTime);
      timeRange(p.startTime, p.endTime);
      required(p.changeReason);
      maxLength(p.changeReason, 500);
    },
    {
      submission: {
        action: async () => {
          const v = this.model();
          this.submitted.emit({
            weekNumber: Number(v.weekNumber),
            venueId: v.venueId ?? '',
            date: v.date,
            startTime: v.startTime,
            endTime: v.endTime,
            changeReason: v.changeReason.trim(),
          });
          return undefined;
        },
      },
    },
  );
}
