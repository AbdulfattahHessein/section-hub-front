import { Component, computed, effect, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { FormField, FormRoot, form, min, required } from '@angular/forms/signals';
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
import { AR_LOCALE, localeFor } from '../../../../shared/utils/format-locale';

export interface SessionFormValue {
  weekNumber: number;
  date: string;
  venueId: string | null;
  startTime: string | null;
  endTime: string | null;
}

/**
 * One-off session for the section. The venue is optional; when left empty the
 * backend falls back to the section's weekly slot venue.
 */
@Component({
  selector: 'app-session-form-modal',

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
  templateUrl: './session-form-modal.component.html',
})
export class SessionFormModalComponent {
  readonly venues = input.required<VenueOption[]>();
  readonly termStart = input<string | null>(null);
  readonly termEnd = input<string | null>(null);
  readonly saving = input<boolean>(false);

  readonly closed = output<void>();
  readonly submitted = output<SessionFormValue>();

  protected readonly venueOptions = computed(() =>
    this.venues().map((v) => ({ value: v.id, label: v.name })),
  );

  private readonly model = signal<{
    weekNumber: number;
    date: string;
    venueId: string | null;
    startTime: string;
    endTime: string;
  }>({
    weekNumber: 1,
    date: '',
    venueId: null,
    startTime: '',
    endTime: '',
  });

  /** Optimus' select is bound to a plain value, not to a form field. */
  protected readonly venueId = computed(() => this.model().venueId);
  protected readonly weekNumber = computed(() => this.model().weekNumber);

  private readonly translate = inject(TranslateService);

  /**
   * The term's weeks, generated from its own dates, plus the week a meeting held after the term
   * falls in. A class can happen outside the term — a makeup, an intensive week — and the API has
   * always accepted that week number; offering only 1..N here made the form unable to file the
   * one meeting a TA actually needed to create. The in-term choices are unchanged.
   */
  protected readonly weekOptions = computed(() => {
    const start = this.termStart();
    const end = this.termEnd();
    if (!start || !end) return [{ value: 1, label: '1' }];

    const first = new Date(start);
    const last = new Date(end);
    const total = Math.max(1, Math.floor((last.getTime() - first.getTime()) / 604800000) + 1);

    const weeks = Array.from({ length: total }, (_, i) => ({
      value: i + 1,
      label: `${i + 1} — ${new Date(first.getTime() + i * 604800000).toLocaleDateString(AR_LOCALE, { day: 'numeric', month: 'short' })}`,
    }));

    // The week the chosen date lands in, when that date is past the term. The date drives the
    // week, so this keeps the two fields agreeing instead of leaving the select empty.
    const chosen = this.model().weekNumber;
    if (chosen > total) {
      weeks.push({
        value: chosen,
        label: `${chosen} — ${this.translate.instant('sections.outsideTerm')}`,
      });
    }

    return weeks;
  });

  constructor() {
    // The date is the truth: picking a date inside the term moves the week with it, so the
    // two fields can never disagree the way a hand-typed week number allowed.
    effect(() => {
      const date = this.model().date;
      const start = this.termStart();
      if (!date || !start) return;
      const days = Math.floor((new Date(date).getTime() - new Date(start).getTime()) / 86400000);
      const week = Math.floor(days / 7) + 1;
      if (week >= 1 && week !== this.model().weekNumber) {
        this.model.update((m) => ({ ...m, weekNumber: week }));
      }
    });
  }

  protected setWeek(week: number) {
    this.model.update((m) => ({ ...m, weekNumber: week }));
  }

  readonly sessionForm = form(
    this.model,
    (p) => {
      required(p.weekNumber);
      min(p.weekNumber, 1);
      required(p.date);
      timeRange(p.startTime, p.endTime);
    },
    {
      submission: {
        action: async () => {
          const v = this.model();
          this.submitted.emit({
            weekNumber: v.weekNumber,
            date: v.date,
            venueId: v.venueId ?? null,
            startTime: v.startTime || null,
            endTime: v.endTime || null,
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
