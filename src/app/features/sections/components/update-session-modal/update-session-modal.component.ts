import { Component, OnInit, computed, input, output, signal } from '@angular/core';
import { FormField, FormRoot, applyWhen, form, maxLength, required } from '@angular/forms/signals';
import { TranslatePipe } from '@ngx-translate/core';
import { VenueOption } from '../../../../core/lookup/lookup.service';
import { DisableWhenArchivedDirective } from '../../../../shared/disable-when-archived/disable-when-archived.directive';
import { DynamicValidatorMessage } from '../../../../shared/dynamic-signal-error/dynamic-error-message.directive';
import { SelectComponent } from '../../../../shared/select/select.component';
import { timeRange } from '../../../../shared/signal-forms/time-range';
import { Session } from '../../models/section.models';
import { SessionStatus } from '../../../../shared/models/sections.enums';
import { ModalComponent } from '../../../../shared/modal/modal.component';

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

  imports: [
    FormField,
    FormRoot,
    TranslatePipe,
    DynamicValidatorMessage,
    DisableWhenArchivedDirective,
    SelectComponent,
    ModalComponent,
  ],
  templateUrl: './update-session-modal.component.html',
})
export class UpdateSessionModalComponent implements OnInit {
  readonly target = input.required<Session>();
  readonly venues = input.required<VenueOption[]>();
  readonly saving = input<boolean>(false);

  readonly closed = output<void>();
  readonly submitted = output<UpdateSessionFormValue>();

  // Completed is system-set only; manual choices exclude it.
  readonly statusOptions = [
    { value: SessionStatus.Scheduled, label: 'Scheduled', labelKey: 'sections.scheduled' },
    { value: SessionStatus.Rescheduled, label: 'Rescheduled', labelKey: 'sections.rescheduled' },
    { value: SessionStatus.Cancelled, label: 'Cancelled', labelKey: 'sections.cancelled' },
    { value: SessionStatus.Makeup, label: 'Makeup session', labelKey: 'sections.makeup' },
  ];

  readonly venueOptions = computed(() =>
    this.venues().map((v) => ({ value: v.id, label: v.name })),
  );

  private readonly model = signal<{
    venueId: string | null;
    date: string;
    startTime: string;
    endTime: string;
    status: SessionStatus;
    changeReason: string;
  }>({
    venueId: null,
    date: '',
    startTime: '10:00',
    endTime: '12:00',
    status: SessionStatus.Rescheduled,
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
        ({ valueOf }) => valueOf(p.status) !== SessionStatus.Scheduled,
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
            venueId: v.venueId ?? '',
            date: v.date,
            startTime: v.startTime,
            endTime: v.endTime,
            status: v.status,
            changeReason: v.changeReason.trim(),
          });
          return undefined;
        },
      },
    },
  );

  ngOnInit() {
    const target = this.target();
    this.model.set({
      venueId: target.venueId,
      date: target.date,
      startTime: target.startTime.slice(0, 5),
      endTime: target.endTime.slice(0, 5),
      status: target.status === SessionStatus.Scheduled ? SessionStatus.Rescheduled : target.status,
      changeReason: target.changeReason ?? '',
    });
  }
}
