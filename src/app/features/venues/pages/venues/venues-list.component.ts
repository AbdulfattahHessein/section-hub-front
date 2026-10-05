import { Component, inject, signal } from '@angular/core';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { ViewSwitchComponent } from '../../../../shared/view-switch/view-switch.component';
import { HasPermissionDirective } from '../../../../core/auth/has-permission.directive';
import { AppPermissions } from '../../../../core/auth/permissions';
import { extractApiErrorMessage } from '../../../../core/api/api-error';
import { Venue, VenueType } from '../../models/venue.models';
import { VenuesService } from '../../services/venues.service';
import { VenueFiltersComponent } from '../../components/venue-filters/venue-filters.component';
import { VenueTableComponent } from '../../components/venue-table/venue-table.component';
import { VenueCardsComponent } from '../../components/venue-cards/venue-cards.component';
import {
  VenueFormModalComponent,
  VenueFormValue,
} from '../../components/venue-form-modal/venue-form-modal.component';

@Component({
  selector: 'app-venues-list',
  standalone: true,
  imports: [
    TranslatePipe,
    HasPermissionDirective,
    ViewSwitchComponent,
    VenueFiltersComponent,
    VenueTableComponent,
    VenueCardsComponent,
    VenueFormModalComponent,
  ],
  templateUrl: './venues-list.component.html',
})
export class VenuesListComponent {
  private readonly api = inject(VenuesService);
  private readonly translate = inject(TranslateService);
  readonly view = signal<'auto' | 'table' | 'cards'>('auto');
  readonly P = AppPermissions;

  readonly venueTypes = [VenueType.Lab, VenueType.LectureHall, VenueType.Classroom];

  readonly items = signal<Venue[]>([]);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly search = signal('');
  readonly filterType = signal('');
  readonly showModal = signal(false);
  readonly editing = signal<Venue | null>(null);
  readonly saving = signal(false);
  readonly formError = signal<string | null>(null);

  constructor() {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.api
      .list({
        searchTerm: this.search() || undefined,
        venueType: this.filterType() ? (Number(this.filterType()) as VenueType) : undefined,
      })
      .subscribe({
        next: (rows) => {
          this.items.set(rows);
          this.loading.set(false);
        },
        error: (err) => {
          this.error.set(this.msg(err));
          this.loading.set(false);
        },
      });
  }

  onSearch(value: string): void {
    this.search.set(value);
    this.load();
  }

  onFilterType(value: string): void {
    this.filterType.set(value);
    this.load();
  }

  openCreate(): void {
    this.editing.set(null);
    this.formError.set(null);
    this.showModal.set(true);
  }

  openEdit(row: Venue): void {
    this.editing.set(row);
    this.formError.set(null);
    this.showModal.set(true);
  }

  closeModal(): void {
    this.showModal.set(false);
  }

  submit(value: VenueFormValue): void {
    if (this.saving()) return;
    const payload = {
      name: value.name.trim(),
      venueType: value.venueType,
      building: value.building.trim() || null,
      floor: value.floor.trim() || null,
      capacity: Number(value.capacity),
      labDetails:
        value.venueType === VenueType.Lab
          ? {
              computersCount: value.computersCount === null ? null : Number(value.computersCount),
              hasProjector: value.hasProjector,
              hasInternet: value.hasInternet,
              notes: value.notes.trim() || null,
            }
          : null,
    };
    this.saving.set(true);
    this.formError.set(null);
    const req = this.editing()
      ? this.api.update(this.editing()!.id, payload)
      : this.api.create(payload);
    req.subscribe({
      next: () => {
        this.saving.set(false);
        this.showModal.set(false);
        this.load();
      },
      error: (err) => {
        this.formError.set(this.msg(err));
        this.saving.set(false);
      },
    });
  }

  delete(row: Venue): void {
    this.api.delete(row.id).subscribe({
      next: () => this.load(),
      error: (err) => this.error.set(this.msg(err)),
    });
  }

  private msg(err: unknown): string {
    const m = extractApiErrorMessage(err);
    return m.startsWith('common.') ? this.translate.instant(m) : m;
  }
}
