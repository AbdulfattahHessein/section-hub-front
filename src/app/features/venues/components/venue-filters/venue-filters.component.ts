import { Component, input, model, output } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { SelectComponent, type SelectOption } from '../../../../shared/select/select.component';
import { SearchClearDirective } from '../../../../shared/search-clear/search-clear.directive';
import { VenueType } from '../../models/venue.models';

@Component({
  selector: 'app-venue-filters',
  imports: [TranslatePipe, SelectComponent, SearchClearDirective],
  templateUrl: './venue-filters.component.html',
})
export class VenueFiltersComponent {
  readonly search = input<string>('');
  readonly filterType = model<VenueType | null>(null);

  readonly searchChange = output<string>();

  protected readonly venueTypeOptions: readonly SelectOption<VenueType>[] = [
    { value: VenueType.Lab, label: 'Lab', labelKey: 'venues.lab' },
    { value: VenueType.LectureHall, label: 'Lecture hall', labelKey: 'venues.lectureHall' },
    { value: VenueType.Classroom, label: 'Classroom', labelKey: 'venues.classroom' },
  ];
}
