import { Component, input, output } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { VenueType } from '../../models/venue.models';

@Component({
  selector: 'app-venue-filters',
  standalone: true,
  imports: [TranslatePipe],
  templateUrl: './venue-filters.component.html',
})
export class VenueFiltersComponent {
  readonly search = input<string>('');
  readonly filterType = input<string>('');
  readonly venueTypes = input.required<VenueType[]>();

  readonly searchChange = output<string>();
  readonly filterTypeChange = output<string>();

  venueTypeKey(t: VenueType): string {
    return t === VenueType.Lab
      ? 'venues.lab'
      : t === VenueType.LectureHall
        ? 'venues.lectureHall'
        : 'venues.classroom';
  }
}
