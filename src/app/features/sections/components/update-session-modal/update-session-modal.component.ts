import { Component, OnInit, computed, inject, input, output, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { FormField, FormRoot, applyWhen, form, maxLength, required } from '@angular/forms/signals';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { DatePicker } from '@openng/optimus-ui/datepicker';
import { Dialog } from '@openng/optimus-ui/dialog';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Select } from '@openng/optimus-ui/select';
import { VenueOption } from '../../../../core/lookup/lookup.service';
import { DisableWhenArchivedDirective } from '../../../../shared/disable-when-archived/disable-when-archived.directive';
import { DynamicValidatorMessage } from '../../../../shared/dynamic-signal-error/dynamic-error-message.directive';
import { timeRange } from '../../../../shared/signal-forms/time-range';
import { SessionStatus } from '../../../../shared/models/sections.enums';
import { Session } from '../../models/section.models';

export interface UpdateSessionFormValue {
  venueId: string;
  date: string;
  startTime: string;
  endTime: string;
  status: SessionStatus;
  changeReason: string;
}

/** Completed is system-set only, so manual choices exclude it. */
const STATUS_KEYS = [
  { value: SessionStatus.Scheduled, key: 'sections.scheduled' },
  { value: SessionStatus.Rescheduled, key: 'sections.rescheduled' },
  { value: SessionStatus.Cancelled, key: 'sections.cancelled' },
  { value: SessionStatus.Makeup, key: 'sections.makeup' },
];

/**
 * Reschedule / move a session: venue, date, time and status. A reason is
 * required for any status except Scheduled (the backend enforces the same).
 */
@Component({
  selector: 'app-update-session-modal',

  imports: [
    FormField,
    FormRoot,
    FormsModule,
    TranslatePipe,
    ButtonDirective,
    DatePicker,
    Dialog,
    InputText,
    Select,
    DisableWhenArchivedDirective,
    DynamicValidatorMessage,
  ],
  templateUrl: './update-session-modal.component.html',
})
export class UpdateSessionModalComponent implements OnInit {
  private readonly translate = inject(TranslateService);

  /** Labels are resolved with `instant`, so re-run when a file lands. */
  private readonly langChanged = toSignal(this.translate.onLangChange, { initialValue: null });

  readonly target = input.required<Session>();
  readonly venues = input.required<VenueOption[]>();
  readonly saving = input<boolean>(false);

  readonly closed = output<void>();
  readonly submitted = output<UpdateSessionFormValue>();

  protected readonly statusOptions = computed(() => {
    this.langChanged();
    return STATUS_KEYS.map((s) => ({ value: s.value, label: this.translate.instant(s.key) }));
  });

  protected readonly venueOptions = computed(() =>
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

  /** Optimus' selects are bound to plain values, not to form fields. */
  protected readonly venueId = computed(() => this.model().venueId);
  protected readonly status = computed(() => this.model().status);

  readonly updateForm = form(
    this.model,
    (p) => {
      required(p.venueId);
      required(p.date);
      required(p.startTime);
      required(p.endTime);
      timeRange(p.startTime, p.endTime);
      maxLength(p.changeReason, 500);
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

  protected setVenue(value: string | null) {
    this.model.update((m) => ({ ...m, venueId: value }));
  }

  protected setStatus(value: SessionStatus | null) {
    if (value === null) return;
    this.model.update((m) => ({ ...m, status: value }));
  }

  protected onVisibleChange(visible: boolean) {
    if (!visible) this.closed.emit();
  }
}
