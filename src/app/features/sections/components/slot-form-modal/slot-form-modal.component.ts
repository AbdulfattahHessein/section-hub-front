import { Component, OnInit, input, output, signal } from '@angular/core';
import { FormField, FormRoot, form, required } from '@angular/forms/signals';
import { TranslatePipe } from '@ngx-translate/core';
import { DynamicValidatorMessage } from '../../../../shared/dynamic-signal-error/dynamic-error-message.directive';
import { DisableWhenArchivedDirective } from '../../../../shared/disable-when-archived/disable-when-archived.directive';
import { timeRange } from '../../../../shared/signal-forms/time-range';
import { VenueOption } from '../../../../core/lookup/lookup.service';
import { Slot, WeekDays } from '../../models/section.models';

export interface SlotFormValue {
  venueId: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
}

// Native <select> values are strings; dayOfWeek is numeric and converted on submit.
interface SlotFormModel {
  venueId: string;
  dayOfWeek: string;
  startTime: string;
  endTime: string;
}

@Component({
  selector: 'app-slot-form-modal',
  standalone: true,
  imports: [FormField, FormRoot, TranslatePipe, DynamicValidatorMessage, DisableWhenArchivedDirective],
  templateUrl: './slot-form-modal.component.html',
})
export class SlotFormModalComponent implements OnInit {
  readonly venues = input.required<VenueOption[]>();
  readonly editing = input<Slot | null>(null);
  readonly saving = input<boolean>(false);

  readonly closed = output<void>();
  readonly submitted = output<SlotFormValue>();

  protected readonly weekDays = WeekDays;

  private readonly model = signal<SlotFormModel>({
    venueId: '',
    dayOfWeek: '6',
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
          this.submitted.emit({
            venueId: v.venueId,
            dayOfWeek: Number(v.dayOfWeek),
            startTime: v.startTime,
            endTime: v.endTime,
          });
          return undefined;
        },
      },
    },
  );

  ngOnInit(): void {
    const editing = this.editing();
    if (editing) {
      this.model.set({
        venueId: editing.venueId,
        dayOfWeek: String(editing.dayOfWeek),
        startTime: editing.startTime.slice(0, 5),
        endTime: editing.endTime.slice(0, 5),
      });
    }
  }

  dayKey(d: number): string {
    return (
      [
        'days.sunday',
        'days.monday',
        'days.tuesday',
        'days.wednesday',
        'days.thursday',
        'days.friday',
        'days.saturday',
      ][d] ?? ''
    );
  }
}
