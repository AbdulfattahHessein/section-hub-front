import { Component, computed, inject, model } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { IconField } from '@openng/optimus-ui/iconfield';
import { InputIcon } from '@openng/optimus-ui/inputicon';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Select } from '@openng/optimus-ui/select';
import { VenueType } from '../../models/venue.models';

/**
 * Venue toolbar: free-text search, type and minimum capacity. All three feed
 * the same query, so the page only has to watch its filter signals.
 */
@Component({
  selector: 'app-venue-filters',
  imports: [
    TranslatePipe,
    FormsModule,
    IconField,
    InputIcon,
    InputText,
    Select,
  ],
  templateUrl: './venue-filters.component.html',
  styleUrl: './venue-filters.component.css',
})
export class VenueFiltersComponent {
  private readonly translate = inject(TranslateService);

  /** Labels are resolved with `instant`, so re-run when a file lands. */
  private readonly langChanged = toSignal(this.translate.onLangChange, { initialValue: null });

  readonly search = model<string>('');
  readonly filterType = model<VenueType | null>(null);
  readonly minCapacity = model<number | null>(null);

  protected readonly typeOptions = computed(() => {
    this.langChanged();
    return [
      { label: this.translate.instant('venues.lab'), value: VenueType.Lab },
      { label: this.translate.instant('venues.lectureHall'), value: VenueType.LectureHall },
      { label: this.translate.instant('venues.classroom'), value: VenueType.Classroom },
    ];
  });

  protected onSearchInput(raw: string) {
    this.search.set(raw);
  }

  protected onCapacityInput(raw: string) {
    const trimmed = raw.trim();
    this.minCapacity.set(trimmed === '' ? null : Math.max(Number(trimmed) || 0, 0));
  }
}