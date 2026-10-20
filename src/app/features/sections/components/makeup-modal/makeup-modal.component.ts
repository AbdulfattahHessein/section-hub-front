import { Component, computed, effect, input, output, signal } from '@angular/core';
import { FormField, FormRoot, form, maxLength, min, required } from '@angular/forms/signals';
import { TranslatePipe } from '@ngx-translate/core';
import { DynamicValidatorMessage } from '../../../../shared/dynamic-signal-error/dynamic-error-message.directive';
import { DisableWhenArchivedDirective } from '../../../../shared/disable-when-archived/disable-when-archived.directive';
import { LocalizedDatePipe } from '../../../../shared/pipes/localized-date.pipe';
import { SelectComponent } from '../../../../shared/select/select.component';
import { timeRange } from '../../../../shared/signal-forms/time-range';
import { VenueOption } from '../../../../core/lookup/lookup.service';
import { ModalComponent } from '../../../../shared/modal/modal.component';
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

@Component({
  selector: 'app-makeup-modal',

  imports: [
    FormField,
    FormRoot,
    TranslatePipe,
    LocalizedDatePipe,
    DynamicValidatorMessage,
    DisableWhenArchivedDirective,
    SelectComponent,
    ModalComponent,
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

  readonly venueOptions = computed(() =>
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

  constructor() {
    // The week starts on the compensated session's week so the two rows read as a pair; the
    // TA can still move it (a makeup is often held in a later week).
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
}
