import { Component, computed, inject, model } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { DatePicker } from '@openng/optimus-ui/datepicker';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Select } from '@openng/optimus-ui/select';
import { DAY_KEYS, type TimeFilterState } from '../../timetable.helpers';

/**
 * Shared day/date/point/interval fields. Binds one filter object;
 * keeps point-in-time and interval mutually exclusive.
 * Host is display:contents so fields join the parent grid.
 */
@Component({
  selector: 'app-time-fields',
  imports: [FormsModule, TranslatePipe, DatePicker, InputText, Select],
  templateUrl: './time-fields.component.html',
  styles: ':host { display: contents; }',
})
export class TimeFieldsComponent {
  /** The timetable renders this component more than once per page, so field
   *  ids have to be unique per instance for `label[for]` to keep pointing at
   *  its own control. */
  private static seq = 0;
  protected readonly uid = `time-fields-${++TimeFieldsComponent.seq}`;

  private readonly translate = inject(TranslateService);

  /** Day names are translated once per language change, so the select can
   *  filter/render plain labels instead of i18n keys. */
  private readonly langChanged = toSignal(this.translate.onLangChange, { initialValue: null });

  readonly filter = model.required<TimeFilterState>();

  protected readonly dayOptions = computed(() => {
    this.langChanged();
    return DAY_KEYS.map((labelKey, value) => ({
      value,
      label: this.translate.instant(labelKey),
    }));
  });

  setDay(v: number | null) {
    this.filter.update((f) => ({ ...f, day: v }));
  }

  /** A point-in-time and an interval are mutually exclusive (backend: point wins). */
  setPoint(v: string) {
    this.filter.update((f) => ({
      ...f,
      pointTime: v,
      startTime: v ? '' : f.startTime,
      endTime: v ? '' : f.endTime,
    }));
  }

  setStart(v: string) {
    this.filter.update((f) => ({ ...f, startTime: v, pointTime: v ? '' : f.pointTime }));
  }

  setEnd(v: string) {
    this.filter.update((f) => ({ ...f, endTime: v, pointTime: v ? '' : f.pointTime }));
  }

  /** A specific date implies its own weekday on the backend. */
  setDate(v: string | null) {
    const date = v ?? '';
    this.filter.update((f) => ({ ...f, date, day: date ? null : f.day }));
  }
}
