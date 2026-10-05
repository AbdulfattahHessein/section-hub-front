import { Component, OnInit, input, output } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { TranslatePipe } from '@ngx-translate/core';
import { DynamicValidatorMessage } from '../../../../shared/dynamic-error/core/dynamic-validator-message.directive';
import { VenueOption } from '../../../../core/lookup/lookup.service';
import { Slot, WeekDays } from '../../models/section.models';

export interface SlotFormValue {
  venueId: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
}

@Component({
  selector: 'app-slot-form-modal',
  standalone: true,
  imports: [ReactiveFormsModule, TranslatePipe, DynamicValidatorMessage],
  templateUrl: './slot-form-modal.component.html',
})
export class SlotFormModalComponent implements OnInit {
  readonly venues = input.required<VenueOption[]>();
  readonly editing = input<Slot | null>(null);
  readonly saving = input<boolean>(false);
  readonly formError = input<string | null>(null);

  readonly closed = output<void>();
  readonly submitted = output<SlotFormValue>();

  protected readonly weekDays = WeekDays;

  readonly form = new FormGroup({
    venueId: new FormControl<string>('', { nonNullable: true, validators: [Validators.required] }),
    dayOfWeek: new FormControl<number>(6, { nonNullable: true, validators: [Validators.required] }),
    startTime: new FormControl<string>('10:00', {
      nonNullable: true,
      validators: [Validators.required],
    }),
    endTime: new FormControl<string>('12:00', {
      nonNullable: true,
      validators: [Validators.required],
    }),
  });

  ngOnInit(): void {
    const editing = this.editing();
    if (editing) {
      this.form.reset({
        venueId: editing.venueId,
        dayOfWeek: editing.dayOfWeek,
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

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    this.submitted.emit({ ...v, dayOfWeek: Number(v.dayOfWeek) });
  }
}
