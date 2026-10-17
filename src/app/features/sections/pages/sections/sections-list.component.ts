import { Component, HostListener, computed, effect, inject, signal, untracked } from '@angular/core';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import type { Observable } from 'rxjs';
import { AcademicContextService } from '../../../../core/academic/academic-context.service';
import { HasPermissionDirective } from '../../../../core/auth/has-permission.directive';
import { AppPermissions } from '../../../../core/auth/permissions';
import { UserType } from '../../../../core/auth/user-type';
import {
  PersonOption as LookupPerson,
  LookupService,
  OfferingOption,
  VenueOption,
} from '../../../../core/lookup/lookup.service';
import { DisableWhenArchivedDirective } from '../../../../shared/disable-when-archived/disable-when-archived.directive';
import { PagerComponent } from '../../../../shared/pager/pager.component';
import { SelectComponent, type SelectOption } from '../../../../shared/select/select.component';
import { StatCardComponent } from '../../../../shared/stat-card/stat-card.component';
import { ViewSwitchComponent } from '../../../../shared/view-switch/view-switch.component';
import { SectionCardsComponent } from '../../components/section-cards/section-cards.component';
import {
  SectionFormModalComponent,
  SectionFormValue,
} from '../../components/section-form-modal/section-form-modal.component';
import { SectionStaffModalComponent } from '../../components/section-staff-modal/section-staff-modal.component';
import { SectionTableComponent } from '../../components/section-table/section-table.component';
import { Section, SectionStats } from '../../models/section.models';
import { SectionsService } from '../../services/sections.service';

@Component({
  selector: 'app-sections-list',

  imports: [
    TranslatePipe,
    HasPermissionDirective,
    DisableWhenArchivedDirective,
    SelectComponent,
    StatCardComponent,
    ViewSwitchComponent,
    PagerComponent,
    SectionTableComponent,
    SectionCardsComponent,
    SectionFormModalComponent,
    SectionStaffModalComponent,
  ],
  templateUrl: './sections-list.component.html',
})
export class SectionsListComponent {
  private readonly api = inject(SectionsService);
  private readonly lookup = inject(LookupService);
  private readonly academic = inject(AcademicContextService);
  private readonly translate = inject(TranslateService);
  readonly view = signal<'auto' | 'table' | 'cards'>('auto');
  readonly P = AppPermissions;

  readonly items = signal<Section[]>([]);
  readonly offerings = signal<OfferingOption[]>([]);
  readonly tas = signal<LookupPerson[]>([]);
  readonly venues = signal<VenueOption[]>([]);
  readonly loading = signal(false);

  // Filters — any change returns the user to page one (effect in the constructor).
  readonly search = signal('');
  readonly filterOfferingId = signal<string | null>(null);
  readonly filterVenueId = signal<string | null>(null);
  readonly filterTAId = signal<string | null>(null);
  readonly filterFull = signal<boolean | null>(null);

  // Pagination.
  readonly page = signal(1);
  readonly pageSize = signal(10);
  readonly totalCount = signal(0);
  readonly totalPages = signal(1);

  readonly stats = signal<SectionStats | null>(null);
  readonly statsLoading = signal(false);
  readonly showModal = signal(false);
  readonly editing = signal<Section | null>(null);
  readonly saving = signal(false);

  readonly showStaffModal = signal(false);
  readonly staffTarget = signal<Section | null>(null);

  readonly openMenuId = signal<string | null>(null);

  readonly fullnessOptions: SelectOption<boolean>[] = [
    { value: true, label: 'Full', labelKey: 'sections.fullness.full' },
    { value: false, label: 'Has seats', labelKey: 'sections.fullness.open' },
  ];

  readonly offeringOptions = computed(() =>
    this.offerings().map((o) => ({ value: o.id, label: `${o.courseCode} ${o.courseTitle}` })),
  );

  readonly venueOptions = computed(() =>
    this.venues().map((v) => ({ value: v.id, label: v.name })),
  );

  readonly taOptions = computed(() => this.tas().map((t) => ({ value: t.id, label: t.name })));

  @HostListener('document:click')
  closeMenu() {
    this.openMenuId.set(null);
  }

  @HostListener('document:keydown.escape')
  closeMenuOnEscape() {
    this.openMenuId.set(null);
  }

  toggleMenu(id: string) {
    this.openMenuId.update((v) => (v === id ? null : id));
  }

  constructor() {
    this.lookup
      .people({ userType: UserType.TeachingAssistant })
      .subscribe({ next: (t) => this.tas.set(t) });
    this.lookup.venues().subscribe({ next: (v) => this.venues.set(v) });

    // Course dropdown follows the global term; it does not trigger loading itself.
    effect(() => {
      const t = this.academic.termId();
      this.lookup
        .offerings(t ? { termId: t } : undefined)
        .subscribe({
          next: (o) => {
            this.offerings.set(o);
            // A stale selection from an old term gets cleared — the filter effect handles loading.
            untracked(() => {
              if (this.filterOfferingId() && !o.some((x) => x.id === this.filterOfferingId())) {
                this.filterOfferingId.set('');
              }
            });
          },
        });
    });

    // Any filter (or term) change → first page + reload list and counters.
    effect(() => {
      this.academic.termId();
      this.search();
      this.filterOfferingId();
      this.filterVenueId();
      this.filterTAId();
      this.filterFull();
      untracked(() => {
        this.page.set(1);
        this.load();
        this.loadStats();
      });
    });
  }

  buildFilter() {
    return {
      courseOfferingId: this.filterOfferingId() || undefined,
      termId: this.academic.termId() || undefined,
      searchTerm: this.search() || undefined,
      venueId: this.filterVenueId() || undefined,
      tAUserId: this.filterTAId() || undefined,
      isFull: this.filterFull(),
    };
  }

  load() {
    this.loading.set(true);
    const { courseOfferingId, termId, searchTerm, venueId, tAUserId, isFull } = this.buildFilter();
    this.api
      .paged({
        courseOfferingId,
        termId,
        searchTerm,
        venueId,
        tAUserId,
        isFull,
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

  /** Fill ratio = enrolled count over total capacity. */
  fillRate() {
    const s = this.stats();
    if (!s || !s.capacity) return '0%';
    return `${Math.round((s.enrolled / s.capacity) * 100)}%`;
  }

  /** Counters follow the same list filters — refresh on every filter change. */
  loadStats() {
    this.statsLoading.set(true);
    const { courseOfferingId, termId, searchTerm, venueId, tAUserId, isFull } = this.buildFilter();
    this.api.stats({ courseOfferingId, termId, searchTerm, venueId, tAUserId, isFull }).subscribe({
      next: (s) => {
        this.stats.set(s);
        this.statsLoading.set(false);
      },
      error: () => {
        this.statsLoading.set(false);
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

  openEdit(row: Section) {
    this.openMenuId.set(null);
    this.editing.set(row);
    this.showModal.set(true);
  }

  closeModal() {
    this.showModal.set(false);
  }

  submit(value: SectionFormValue) {
    if (this.saving()) return;
    this.saving.set(true);
    const req: Observable<unknown> = this.editing()
      ? this.api.update(this.editing()!.id, value.sectionNumber.trim(), Number(value.maxCapacity))
      : this.api.create({
          courseOfferingId: value.courseOfferingId,
          sectionNumber: value.sectionNumber.trim(),
          maxCapacity: Number(value.maxCapacity),
        });
    req.subscribe({
      next: () => {
        this.saving.set(false);
        this.showModal.set(false);
        this.reloadAll();
      },
      error: (err) => {
        this.saving.set(false);
      },
    });
  }

  delete(row: Section) {
    this.openMenuId.set(null);
    this.api.delete(row.id).subscribe({
      next: () => this.reloadAll(),
    });
  }

  /** Reload the list and counters (after creating/updating/deleting a section). */
  private reloadAll() {
    this.load();
    this.loadStats();
  }

  openStaff(row: Section) {
    this.openMenuId.set(null);
    this.staffTarget.set(row);
    this.showStaffModal.set(true);
  }
}
