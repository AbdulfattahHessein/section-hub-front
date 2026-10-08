import { Component, OnInit, input, output, signal } from '@angular/core';
import { FormField, FormRoot, applyWhen, form, maxLength, required } from '@angular/forms/signals';
import { TranslatePipe } from '@ngx-translate/core';
import { DynamicValidatorMessage } from '../../../../shared/dynamic-signal-error/dynamic-error-message.directive';
import { DisableWhenArchivedDirective } from '../../../../shared/disable-when-archived/disable-when-archived.directive';
import { timeRange } from '../../../../shared/signal-forms/time-range';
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

// Native <select> values are strings; status is numeric and converted on submit.
interface UpdateSessionFormModel {
  venueId: string;
  date: string;
  startTime: string;
  endTime: string;
  status: string;
  changeReason: string;
}

@Component({
  selector: 'app-update-session-modal',
  standalone: true,
  imports: [FormField, FormRoot, TranslatePipe, DynamicValidatorMessage, DisableWhenArchivedDirective],
  templateUrl: './update-session-modal.component.html',
})
export class UpdateSessionModalComponent implements OnInit {
  readonly target = input.required<Session>();
  readonly venues = input.required<VenueOption[]>();
  readonly saving = input<boolean>(false);

  readonly closed = output<void>();
  readonly submitted = output<UpdateSessionFormValue>();

  // Completed is system-set only; manual choices exclude it.
  protected readonly statuses = [
    SessionStatus.Scheduled,
    SessionStatus.Rescheduled,
    SessionStatus.Cancelled,
    SessionStatus.Makeup,
  ];

  private readonly model = signal<UpdateSessionFormModel>({
    venueId: '',
    date: '',
    startTime: '10:00',
    endTime: '12:00',
    status: String(SessionStatus.Rescheduled),
    changeReason: '',
  });

  readonly updateForm = form(
    this.model,
    (p) => {
      required(p.venueId);
      required(p.date);
      required(p.startTime);
      required(p.endTime);
      timeRange(p.startTime, p.endTime);
      maxLength(p.changeReason, 500);
      // Backend requires a reason for any status except Scheduled.
      applyWhen(
        p.changeReason,
        ({ valueOf }) => valueOf(p.status) !== String(SessionStatus.Scheduled),
        (r) => {
          required(r);
        },
      );
    },
    {
      submission: {
        action: async () => {
          const v = this.model();
          this.submitted.emit({
            venueId: v.venueId,
            date: v.date,
            startTime: v.startTime,
            endTime: v.endTime,
            status: Number(v.status) as SessionStatus,
            changeReason: v.changeReason.trim(),
          });
          return undefined;
        },
      },
    },
  );

  ngOnInit(): void {
    const target = this.target();
    this.model.set({
      venueId: target.venueId,
      date: target.date,
      startTime: target.startTime.slice(0, 5),
      endTime: target.endTime.slice(0, 5),
      status: String(
        target.status === SessionStatus.Scheduled ? SessionStatus.Rescheduled : target.status,
      ),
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
}
