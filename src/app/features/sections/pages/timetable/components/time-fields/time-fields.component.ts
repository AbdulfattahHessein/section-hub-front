import { Component, model } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { SelectComponent } from '../../../../../../shared/select/select.component';
import { DAY_KEYS, type TimeFilterState } from '../../timetable.helpers';

/**
 * Shared day/date/point/interval fields. Binds one filter object;
 * keeps point-in-time and interval mutually exclusive.
 * Host is display:contents so fields join the parent grid.
 */
@Component({
  selector: 'app-time-fields',
  imports: [TranslatePipe, SelectComponent],
  templateUrl: './time-fields.component.html',
  styles: ':host { display: contents; }',
})
export class TimeFieldsComponent {
  /** The timetable renders this component more than once per page, so field
   *  ids have to be unique per instance for `label[for]` to keep pointing at
   *  its own control. */
  private static seq = 0;
  protected readonly uid = `time-fields-${++TimeFieldsComponent.seq}`;

  readonly filter = model.required<TimeFilterState>();

  readonly dayOptions = DAY_KEYS.map((labelKey, value) => ({ value, label: labelKey, labelKey }));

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
  setDate(v: string) {
    this.filter.update((f) => ({ ...f, date: v, day: v ? null : f.day }));
  }
}
