import { Component, OnInit, input, output } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { TranslatePipe } from '@ngx-translate/core';
import { DynamicValidatorMessage } from '../../../../shared/dynamic-error/core/dynamic-validator-message.directive';
import { VenueOption } from '../../../../core/lookup/lookup.service';

export interface MakeupFormValue {
  weekNumber: number;
  venueId: string;
  date: string;
  startTime: string;
  endTime: string;
  effectiveTA_Id: string | null;
  changeReason: string;
}

@Component({
  selector: 'app-makeup-modal',
  standalone: true,
  imports: [ReactiveFormsModule, TranslatePipe, DynamicValidatorMessage],
  templateUrl: './makeup-modal.component.html',
})
export class MakeupModalComponent implements OnInit {
  readonly venues = input.required<VenueOption[]>();
  readonly saving = input<boolean>(false);
  readonly formError = input<string | null>(null);

  readonly closed = output<void>();
  readonly submitted = output<MakeupFormValue>();

  readonly form = new FormGroup({
    weekNumber: new FormControl<number>(1, {
      nonNullable: true,
      validators: [Validators.required, Validators.min(1)],
    }),
    venueId: new FormControl<string>('', { nonNullable: true, validators: [Validators.required] }),
    date: new FormControl<string>('', { nonNullable: true, validators: [Validators.required] }),
    startTime: new FormControl<string>('10:00', {
      nonNullable: true,
      validators: [Validators.required],
    }),
    endTime: new FormControl<string>('12:00', {
      nonNullable: true,
      validators: [Validators.required],
    }),
    effectiveTA_Id: new FormControl<string>('', { nonNullable: true }),
    changeReason: new FormControl<string>('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(500)],
    }),
  });

  ngOnInit(): void {
    this.form.reset({
      weekNumber: 1,
      venueId: '',
      date: '',
      startTime: '10:00',
      endTime: '12:00',
      effectiveTA_Id: '',
      changeReason: '',
    });
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    this.submitted.emit({
      ...v,
      weekNumber: Number(v.weekNumber),
      effectiveTA_Id: v.effectiveTA_Id || null,
      changeReason: v.changeReason.trim(),
    });
  }
}
