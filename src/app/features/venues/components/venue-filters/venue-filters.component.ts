import { Component, input, model, output } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { SelectComponent, type SelectOption } from '../../../../shared/select/select.component';
import { VenueType } from '../../models/venue.models';

@Component({
  selector: 'app-venue-filters',
  imports: [TranslatePipe, SelectComponent],
  templateUrl: './venue-filters.component.html',
})
export class VenueFiltersComponent {
  readonly search = input<string>('');
  readonly filterType = model<VenueType | null>(null);
  readonly minCapacity = model<number | null>(null);

  readonly searchChange = output<string>();

  onMinCapacityInput(raw: string) {
    const trimmed = raw.trim();
    this.minCapacity.set(trimmed === '' ? null : Math.max(Number(trimmed) || 0, 0));
  }

  protected readonly venueTypeOptions: readonly SelectOption<VenueType>[] = [
    { value: VenueType.Lab, label: 'Lab', labelKey: 'venues.lab' },
    { value: VenueType.LectureHall, label: 'Lecture hall', labelKey: 'venues.lectureHall' },
    { value: VenueType.Classroom, label: 'Classroom', labelKey: 'venues.classroom' },
  ];
}
