import { Component, OnInit, computed, input, output, signal } from '@angular/core';
import { FormField, FormRoot, form, required } from '@angular/forms/signals';
import { TranslatePipe } from '@ngx-translate/core';
import { VenueOption } from '../../../../core/lookup/lookup.service';
import { DisableWhenArchivedDirective } from '../../../../shared/disable-when-archived/disable-when-archived.directive';
import { DynamicValidatorMessage } from '../../../../shared/dynamic-signal-error/dynamic-error-message.directive';
import { SelectComponent } from '../../../../shared/select/select.component';
import { timeRange } from '../../../../shared/signal-forms/time-range';
import { Slot } from '../../models/section.models';
import { ModalComponent } from '../../../../shared/modal/modal.component';

export interface SlotFormValue {
  venueId: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
}

@Component({
  selector: 'app-slot-form-modal',

  imports: [
    FormField,
    FormRoot,
    TranslatePipe,
    DynamicValidatorMessage,
    DisableWhenArchivedDirective,
    SelectComponent,
    ModalComponent,
  ],
  templateUrl: './slot-form-modal.component.html',
})
export class SlotFormModalComponent implements OnInit {
  readonly venues = input.required<VenueOption[]>();
  readonly editing = input<Slot | null>(null);
  readonly saving = input<boolean>(false);

  readonly closed = output<void>();
  readonly submitted = output<SlotFormValue>();

  readonly venueOptions = computed(() =>
    this.venues().map((v) => ({ value: v.id, label: v.name })),
  );

  readonly dayOptions = [
    { value: 0, label: 'Sunday', labelKey: 'days.sunday' },
    { value: 1, label: 'Monday', labelKey: 'days.monday' },
    { value: 2, label: 'Tuesday', labelKey: 'days.tuesday' },
    { value: 3, label: 'Wednesday', labelKey: 'days.wednesday' },
    { value: 4, label: 'Thursday', labelKey: 'days.thursday' },
    { value: 5, label: 'Friday', labelKey: 'days.friday' },
    { value: 6, label: 'Saturday', labelKey: 'days.saturday' },
  ];

  private readonly model = signal<{
    venueId: string | null;
    dayOfWeek: number;
    startTime: string;
    endTime: string;
  }>({
    venueId: null,
    dayOfWeek: 6,
    startTime: '10:00',
    endTime: '12:00',
  });

  readonly slotForm = form(
    this.model,
    (p) => {
      required(p.venueId);
      required(p.dayOfWeek);
      required(p.startTime);
      required(p.endTime);
      timeRange(p.startTime, p.endTime);
    },
    {
      submission: {
        action: async () => {
          const v = this.model();
          this.submitted.emit({ ...v, venueId: v.venueId ?? '' });
          return undefined;
        },
      },
    },
  );

  ngOnInit() {
    const editing = this.editing();
    if (editing) {
      this.model.set({
        venueId: editing.venueId,
        dayOfWeek: editing.dayOfWeek,
        startTime: editing.startTime.slice(0, 5),
        endTime: editing.endTime.slice(0, 5),
      });
    }
  }
}
