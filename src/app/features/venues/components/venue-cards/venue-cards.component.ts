import { Component, input, output, signal } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { HasPermissionDirective } from '../../../../core/auth/has-permission.directive';
import { AppPermissions } from '../../../../core/auth/permissions';
import { Venue, VenueType } from '../../models/venue.models';

@Component({
  selector: 'app-venue-cards',
  standalone: true,
  imports: [TranslatePipe, HasPermissionDirective],
  templateUrl: './venue-cards.component.html',
})
export class VenueCardsComponent {
  readonly venues = input.required<Venue[]>();
  protected readonly P = AppPermissions;
  protected readonly pendingDeleteId = signal<string | null>(null);

  readonly edit = output<Venue>();
  readonly delete = output<Venue>();

  venueTypeKey(t: VenueType): string {
    return t === VenueType.Lab
      ? 'venues.lab'
      : t === VenueType.LectureHall
        ? 'venues.lectureHall'
        : 'venues.classroom';
  }

  hasLabInfo(row: Venue): boolean {
    const d = row.labDetails;
    return !!d && (d.computersCount != null || d.hasProjector || d.hasInternet || !!d.notes);
  }

  confirmDelete(row: Venue): void {
    if (this.pendingDeleteId() !== row.id) {
      this.pendingDeleteId.set(row.id);
      return;
    }
    this.pendingDeleteId.set(null);
    this.delete.emit(row);
  }
}
