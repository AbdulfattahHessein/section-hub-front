import { Component, effect, inject, signal, untracked } from '@angular/core';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import type { Observable } from 'rxjs';
import { HasPermissionDirective } from '../../../../core/auth/has-permission.directive';
import { AppPermissions } from '../../../../core/auth/permissions';
import { PagerComponent } from '../../../../shared/pager/pager.component';
import { StatCardComponent } from '../../../../shared/stat-card/stat-card.component';
import { ViewSwitchComponent } from '../../../../shared/view-switch/view-switch.component';
import { VenueCardsComponent } from '../../components/venue-cards/venue-cards.component';
import { VenueFiltersComponent } from '../../components/venue-filters/venue-filters.component';
import {
  VenueFormModalComponent,
  VenueFormValue,
} from '../../components/venue-form-modal/venue-form-modal.component';
import { VenueTableComponent } from '../../components/venue-table/venue-table.component';
import { Venue, VenueStats, VenueType } from '../../models/venue.models';
import { VenuesService } from '../../services/venues.service';

@Component({
  selector: 'app-venues-list',

  imports: [
    TranslatePipe,
    HasPermissionDirective,
    ViewSwitchComponent,
    StatCardComponent,
    PagerComponent,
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
  readonly VenueType = VenueType;

  readonly items = signal<Venue[]>([]);
  readonly loading = signal(false);
  readonly search = signal('');
  readonly filterType = signal<VenueType | null>(null);
  readonly filterMinCapacity = signal<number | null>(null);
  readonly page = signal(1);
  readonly pageSize = signal(10);
  readonly totalCount = signal(0);
  readonly totalPages = signal(1);
  readonly stats = signal<VenueStats | null>(null);
  readonly statsLoading = signal(false);
  readonly showModal = signal(false);
  readonly editing = signal<Venue | null>(null);
  readonly saving = signal(false);

  share(part: number) {
    const total = this.stats()?.total ?? 0;
    if (!total) return '0%';
    return `${Math.round((part / total) * 100)}%`;
  }

  constructor() {
    this.loadStats();
    // Any filter change → first page + reload list and counters.
    effect(() => {
      this.search();
      this.filterType();
      this.filterMinCapacity();
      untracked(() => {
        this.page.set(1);
        this.load();
        this.loadStats();
      });
    });
  }

  /** Counters now follow the same list filters. */
  loadStats() {
    this.statsLoading.set(true);
    this.api
      .stats({
        searchTerm: this.search() || undefined,
        venueType: this.filterType() ?? undefined,
        minCapacity: this.filterMinCapacity() ?? undefined,
      })
      .subscribe({
        next: (s) => {
          this.stats.set(s);
          this.statsLoading.set(false);
        },
        error: () => {
          this.statsLoading.set(false);
        },
      });
  }

  /** Reload the list and counters (after any mutation). */
  private refresh() {
    this.load();
    this.loadStats();
  }

  /** Clicking a card toggles its filter. */
  toggleTypeFilter(type: VenueType) {
    this.filterType.update((v) => (v === type ? null : type));
  }

  load() {
    this.loading.set(true);
    this.api
      .list({
        searchTerm: this.search() || undefined,
        venueType: this.filterType() ?? undefined,
        minCapacity: this.filterMinCapacity() ?? undefined,
        page: this.page(),
        pageSize: this.pageSize(),
      })
      .subscribe({
        next: (paged) => {
          // Deleting the last row of the last page → avoid an empty page.
          if (paged.items.length === 0 && this.page() > 1) {
            this.page.update((p) => p - 1);
            this.load();
            return;
          }
          this.totalCount.set(paged.pagination.totalCount);
          this.totalPages.set(Math.max(paged.pagination.totalPages, 1));
          this.items.set(paged.items);
          this.loading.set(false);
        },
        error: (err) => {
          this.loading.set(false);
        },
      });
  }

  prevPage() {
    if (this.page() > 1) {
      this.page.update((p) => p - 1);
      this.load();
    }
  }

  nextPage() {
    if (this.page() < this.totalPages()) {
      this.page.update((p) => p + 1);
      this.load();
    }
  }

  goToPage(p: number) {
    if (p !== this.page() && p >= 1 && p <= this.totalPages()) {
      this.page.set(p);
      this.load();
    }
  }

  onPageSizeChange(size: number) {
    this.pageSize.set(size);
    this.page.set(1);
    this.load();
  }

  openCreate() {
    this.editing.set(null);
    this.showModal.set(true);
  }

  openEdit(row: Venue) {
    this.editing.set(row);
    this.showModal.set(true);
  }

  closeModal() {
    this.showModal.set(false);
  }

  submit(value: VenueFormValue) {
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
    const req: Observable<unknown> = this.editing()
      ? this.api.update(this.editing()!.id, payload)
      : this.api.create(payload);
    req.subscribe({
      next: () => {
        this.saving.set(false);
        this.showModal.set(false);
        this.refresh();
      },
      error: (err) => {
        this.saving.set(false);
      },
    });
  }

  delete(row: Venue) {
    this.api.delete(row.id).subscribe({
      next: () => this.refresh(),
    });
  }
}
