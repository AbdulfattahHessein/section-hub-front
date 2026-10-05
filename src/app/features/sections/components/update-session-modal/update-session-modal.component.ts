import { Component, OnInit, input, output } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { TranslatePipe } from '@ngx-translate/core';
import { DynamicValidatorMessage } from '../../../../shared/dynamic-error/core/dynamic-validator-message.directive';
import { VenueOption } from '../../../../core/lookup/lookup.service';
import { Session, SessionStatus } from '../../models/section.models';

export interface UpdateSessionFormValue {
  venueId: string;
  date: string;
  startTime: string;
  endTime: string;
  status: SessionStatus;
  changeReason: string;
}

@Component({
  selector: 'app-update-session-modal',
  standalone: true,
  imports: [ReactiveFormsModule, TranslatePipe, DynamicValidatorMessage],
  templateUrl: './update-session-modal.component.html',
})
export class UpdateSessionModalComponent implements OnInit {
  readonly target = input.required<Session>();
  readonly venues = input.required<VenueOption[]>();
  readonly saving = input<boolean>(false);
  readonly formError = input<string | null>(null);

  readonly closed = output<void>();
  readonly submitted = output<UpdateSessionFormValue>();

  protected readonly statuses = [
    SessionStatus.Scheduled,
    SessionStatus.Rescheduled,
    SessionStatus.Cancelled,
    SessionStatus.Makeup,
    SessionStatus.Completed,
  ];

  readonly form = new FormGroup({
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
    status: new FormControl<SessionStatus>(SessionStatus.Rescheduled, {
      nonNullable: true,
    }),
    changeReason: new FormControl<string>('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(500)],
    }),
  });

  constructor() {
    // Backend requires a reason for any status except Scheduled.
    this.form.controls.status.valueChanges.subscribe((s) => {
      const reason = this.form.controls.changeReason;
      if (s === SessionStatus.Scheduled) {
        reason.setValidators([Validators.maxLength(500)]);
      } else {
        reason.setValidators([Validators.required, Validators.maxLength(500)]);
      }
      reason.updateValueAndValidity();
    });
  }

  ngOnInit(): void {
    const target = this.target();
    this.form.reset({
      venueId: target.venueId,
      date: target.date,
      startTime: target.startTime.slice(0, 5),
      endTime: target.endTime.slice(0, 5),
      status:
        target.status === SessionStatus.Scheduled ? SessionStatus.Rescheduled : target.status,
      changeReason: target.changeReason ?? '',
    });
  }

  statusKey(s: SessionStatus): string {
    switch (s) {
      case SessionStatus.Scheduled:
        return 'sections.scheduled';
      case SessionStatus.Rescheduled:
        return 'sections.rescheduled';
      case SessionStatus.Cancelled:
        return 'sections.cancelled';
      case SessionStatus.Makeup:
        return 'sections.makeup';
      case SessionStatus.Completed:
        return 'sections.completed';
    }
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    this.submitted.emit({ ...v, changeReason: v.changeReason.trim() });
  }
}
