import { Component, computed, effect, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { FormField, FormRoot, form, maxLength, min, required } from '@angular/forms/signals';
import { TranslatePipe } from '@ngx-translate/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { DatePicker } from '@openng/optimus-ui/datepicker';
import { Dialog } from '@openng/optimus-ui/dialog';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Select } from '@openng/optimus-ui/select';
import { VenueOption } from '../../../../core/lookup/lookup.service';
import { DisableWhenArchivedDirective } from '../../../../shared/disable-when-archived/disable-when-archived.directive';
import { DynamicValidatorMessage } from '../../../../shared/dynamic-signal-error/dynamic-error-message.directive';
import { LocalizedDatePipe } from '../../../../shared/pipes/localized-date.pipe';
import { timeRange } from '../../../../shared/signal-forms/time-range';
import { Session } from '../../models/section.models';

export interface MakeupFormValue {
  weekNumber: number;
  venueId: string;
  date: string;
  startTime: string;
  endTime: string;
  changeReason: string;
  /** The compensated session when the dialog was opened from its row. */
  makeupForSessionId: string | null;
}

/**
 * Makeup session. When opened from a session row the week is seeded from it so
 * the two rows read as a pair; the TA can still move it to a later week.
 */
@Component({
  selector: 'app-makeup-modal',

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
    LocalizedDatePipe,
  ],
  templateUrl: './makeup-modal.component.html',
})
export class MakeupModalComponent {
  readonly venues = input.required<VenueOption[]>();
  /** The session this makeup stands in for, when the TA started from that row. */
  readonly original = input<Session | null>(null);
  readonly saving = input<boolean>(false);

  readonly closed = output<void>();
  readonly submitted = output<MakeupFormValue>();

  protected readonly venueOptions = computed(() =>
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

  private seeded = false;

  /** Optimus' select is bound to a plain value, not to a form field. */
  protected readonly venueId = computed(() => this.model().venueId);

  constructor() {
    // The week starts on the compensated session's week so the two rows read as a pair.
    effect(() => {
      const original = this.original();
      if (!original || this.seeded) return;
      this.seeded = true;
      this.model.update((m) => ({ ...m, weekNumber: original.weekNumber }));
    });
  }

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
            makeupForSessionId: this.original()?.id ?? null,
          });
          return undefined;
        },
      },
    },
  );

  protected setVenue(value: string | null) {
    this.model.update((m) => ({ ...m, venueId: value }));
  }

  protected onVisibleChange(visible: boolean) {
    if (!visible) this.closed.emit();
  }
}
