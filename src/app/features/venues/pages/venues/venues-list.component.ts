import { Component, effect, inject, signal, untracked } from '@angular/core';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import type { Observable } from 'rxjs';
import { HasPermissionDirective } from '../../../../core/auth/has-permission.directive';
import { AppPermissions } from '../../../../core/auth/permissions';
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
    effect(() => {
      this.search();
      this.filterType();
      untracked(() => this.load());
    });
  }

  /** العدّادات عامة على كل الأماكن، فمش بتتأثر بالفلاتر — بتتحدث لوحدها. */
  loadStats() {
    this.statsLoading.set(true);
    this.api.stats().subscribe({
      next: (s) => {
        this.stats.set(s);
        this.statsLoading.set(false);
      },
      error: () => {
        this.statsLoading.set(false);
      },
    });
  }

  /** إعادة تحميل القائمة والعدّادات (بعد أي تعديل). */
  private refresh() {
    this.load();
    this.loadStats();
  }

  /** الضغط على بطاقة = تطبيق/إلغاء الفلتر المنقول عليها. */
  toggleTypeFilter(type: VenueType) {
    this.filterType.update((v) => (v === type ? null : type));
  }

  load() {
    this.loading.set(true);
    this.api
      .list({
        searchTerm: this.search() || undefined,
        venueType: this.filterType() ?? undefined,
      })
      .subscribe({
        next: (rows) => {
          this.items.set(rows);
          this.loading.set(false);
        },
        error: (err) => {
          this.loading.set(false);
        },
      });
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
