import { Component, OnInit, input, output } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { TranslatePipe } from '@ngx-translate/core';
import { DynamicValidatorMessage } from '../../../../shared/dynamic-error/core/dynamic-validator-message.directive';
import { VenueOption } from '../../../../core/lookup/lookup.service';

export interface SessionFormValue {
  weekNumber: number;
  date: string;
  venueId: string | null;
  startTime: string | null;
  endTime: string | null;
  effectiveTA_Id: string | null;
}

@Component({
  selector: 'app-session-form-modal',
  standalone: true,
  imports: [ReactiveFormsModule, TranslatePipe, DynamicValidatorMessage],
  templateUrl: './session-form-modal.component.html',
})
export class SessionFormModalComponent implements OnInit {
  readonly venues = input.required<VenueOption[]>();
  readonly saving = input<boolean>(false);
  readonly formError = input<string | null>(null);

  readonly closed = output<void>();
  readonly submitted = output<SessionFormValue>();

  readonly form = new FormGroup({
    weekNumber: new FormControl<number>(1, {
      nonNullable: true,
      validators: [Validators.required, Validators.min(1)],
    }),
    date: new FormControl<string>('', { nonNullable: true, validators: [Validators.required] }),
    venueId: new FormControl<string>('', { nonNullable: true }),
    startTime: new FormControl<string>('', { nonNullable: true }),
    endTime: new FormControl<string>('', { nonNullable: true }),
    effectiveTA_Id: new FormControl<string>('', { nonNullable: true }),
  });

  ngOnInit(): void {
    this.form.reset({
      weekNumber: 1,
      date: '',
      venueId: '',
      startTime: '',
      endTime: '',
      effectiveTA_Id: '',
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
      venueId: v.venueId || null,
      startTime: v.startTime || null,
      endTime: v.endTime || null,
      effectiveTA_Id: v.effectiveTA_Id || null,
    });
  }
}
