import { Component, input, output } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { Skeleton } from '@openng/optimus-ui/skeleton';
import { VenueStats, VenueType } from '../../models/venue.models';

/**
 * Counter strip above the list. The type tiles double as filters, so the page
 * only has to say which type is on.
 */
@Component({
  selector: 'app-venue-stats',
  imports: [TranslatePipe, Skeleton],
  templateUrl: './venue-stats.component.html',
  styleUrl: './venue-stats.component.css',
})
export class VenueStatsComponent {
  readonly stats = input<VenueStats | null>(null);
  readonly loading = input(false);
  readonly activeType = input<VenueType | null>(null);

  readonly selectType = output<VenueType>();

  protected readonly VenueType = VenueType;

  share(part: number) {
    const total = this.stats()?.total ?? 0;
    if (!total) return '0%';
    return `${Math.round((part / total) * 100)}%`;
  }
}
