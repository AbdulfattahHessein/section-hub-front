import { Component, OnInit, computed, inject, input, output, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { FormField, FormRoot, form, required } from '@angular/forms/signals';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Dialog } from '@openng/optimus-ui/dialog';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Select } from '@openng/optimus-ui/select';
import { VenueOption } from '../../../../core/lookup/lookup.service';
import { DisableWhenArchivedDirective } from '../../../../shared/disable-when-archived/disable-when-archived.directive';
import { DynamicValidatorMessage } from '../../../../shared/dynamic-signal-error/dynamic-error-message.directive';
import { timeRange } from '../../../../shared/signal-forms/time-range';
import { Slot } from '../../models/section.models';

export interface SlotFormValue {
  venueId: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
}

/** System.DayOfWeek order (Sunday first), with its translation key. */
const WEEKDAYS = [
  { value: 0, key: 'days.sunday' },
  { value: 1, key: 'days.monday' },
  { value: 2, key: 'days.tuesday' },
  { value: 3, key: 'days.wednesday' },
  { value: 4, key: 'days.thursday' },
  { value: 5, key: 'days.friday' },
  { value: 6, key: 'days.saturday' },
];

/**
 * Create/edit dialog for a weekly slot. Optimus' dialog owns the mask, focus
 * trap and Escape handling; the page decides when it exists (`@if`). Selects
 * are bound to plain values because Optimus' select does not take `[formField]`.
 */
@Component({
  selector: 'app-slot-form-modal',

  imports: [
    FormField,
    FormRoot,
    FormsModule,
    TranslatePipe,
    ButtonDirective,
    Dialog,
    InputText,
    Select,
    DisableWhenArchivedDirective,
    DynamicValidatorMessage,
  ],
  templateUrl: './slot-form-modal.component.html',
})
export class SlotFormModalComponent implements OnInit {
  private readonly translate = inject(TranslateService);

  /** Labels are resolved with `instant`, so re-run when a file lands. */
  private readonly langChanged = toSignal(this.translate.onLangChange, { initialValue: null });

  readonly venues = input.required<VenueOption[]>();
  readonly editing = input<Slot | null>(null);
  readonly saving = input<boolean>(false);

  readonly closed = output<void>();
  readonly submitted = output<SlotFormValue>();

  protected readonly isEditing = computed(() => !!this.editing());

  protected readonly venueOptions = computed(() =>
    this.venues().map((v) => ({ value: v.id, label: v.name })),
  );

  protected readonly dayOptions = computed(() => {
    this.langChanged();
    return WEEKDAYS.map((d) => ({ value: d.value, label: this.translate.instant(d.key) }));
  });

  private readonly model = signal<{
    venueId: string | null;
    dayOfWeek: number;
    startTime: string;
    endTime: string;
  }>({
    venueId: null,
    dayOfWeek: 6,
    startTime: '10:00',
    endTime: '12:00',
  });

  /** Optimus' select is bound to plain values, not to a form field. */
  protected readonly venueId = computed(() => this.model().venueId);
  protected readonly dayOfWeek = computed(() => this.model().dayOfWeek);

  readonly slotForm = form(
    this.model,
    (p) => {
      required(p.venueId);
      required(p.dayOfWeek);
      required(p.startTime);
      required(p.endTime);
      timeRange(p.startTime, p.endTime);
    },
    {
      submission: {
        action: async () => {
          const v = this.model();
          this.submitted.emit({ ...v, venueId: v.venueId ?? '' });
          return undefined;
        },
      },
    },
  );

  ngOnInit() {
    const editing = this.editing();
    if (editing) {
      this.model.set({
        venueId: editing.venueId,
        dayOfWeek: editing.dayOfWeek,
        startTime: editing.startTime.slice(0, 5),
        endTime: editing.endTime.slice(0, 5),
      });
    }
  }

  protected setVenue(value: string | null) {
    this.model.update((m) => ({ ...m, venueId: value }));
  }

  protected setDay(value: number | null) {
    this.model.update((m) => ({ ...m, dayOfWeek: value ?? m.dayOfWeek }));
  }

  protected onVisibleChange(visible: boolean) {
    if (!visible) this.closed.emit();
  }
}
