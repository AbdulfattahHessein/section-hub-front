import { BreakpointObserver } from '@angular/cdk/layout';
import { DOCUMENT } from '@angular/common';
import {
  Component,
  computed,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { ConfirmationService } from '@openng/optimus-ui/api';
import { ConfirmDialog } from '@openng/optimus-ui/confirmdialog';
import { Paginator, PaginatorState } from '@openng/optimus-ui/paginator';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { Skeleton } from '@openng/optimus-ui/skeleton';
import { Tooltip } from '@openng/optimus-ui/tooltip';
import { HotToastService } from '@ngxpert/hot-toast';
import { forkJoin, map, type Observable } from 'rxjs';
import { HasPermissionDirective } from '../../../../core/auth/has-permission.directive';
import { AppPermissions } from '../../../../core/auth/permissions';
import { VenueCardsComponent } from '../../components/venue-cards/venue-cards.component';
import { VenueFiltersComponent } from '../../components/venue-filters/venue-filters.component';
import {
  VenueFormModalComponent,
  VenueFormValue,
} from '../../components/venue-form-modal/venue-form-modal.component';
import { VenueTableComponent } from '../../components/venue-table/venue-table.component';
import { VenueStatsComponent } from '../../components/venue-stats/venue-stats.component';
import { Venue, VenueStats, VenueType } from '../../models/venue.models';
import { VenuesService } from '../../services/venues.service';

type VenueView = 'table' | 'cards';

/**
 * Venues screen. Owns the query (search/type/capacity + paging), the counters,
 * the table's selection, both dialogs and the CSV export; the table and card
 * children only render and report.
 */
@Component({
  selector: 'app-venues-list',
  imports: [
    TranslatePipe,
    FormsModule,
    HasPermissionDirective,
    ButtonDirective,
    ConfirmDialog,
    Paginator,
    SelectButton,
    Skeleton,
    Tooltip,
    VenueFiltersComponent,
    VenueStatsComponent,
    VenueTableComponent,
    VenueCardsComponent,
    VenueFormModalComponent,
  ],
  templateUrl: './venues-list.component.html',
  styleUrl: './venues-list.component.css',
  // Optimus' confirmation service is not `providedIn: 'root'`; scoping it to
  // this page keeps the dialog and its state local to the venues screen.
  providers: [ConfirmationService],
})
export class VenuesListComponent {
  private readonly api = inject(VenuesService);
  private readonly translate = inject(TranslateService);
  private readonly toast = inject(HotToastService);
  private readonly confirmation = inject(ConfirmationService);
  private readonly breakpoints = inject(BreakpointObserver);
  private readonly doc = inject(DOCUMENT);

  /** Labels are resolved with `instant`, so re-run when a file lands. */
  private readonly langChanged = toSignal(this.translate.onLangChange, { initialValue: null });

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
  readonly stats = signal<VenueStats | null>(null);
  readonly statsLoading = signal(false);
  readonly showModal = signal(false);
  readonly editing = signal<Venue | null>(null);
  readonly prefill = signal<Venue | null>(null);
  readonly saving = signal(false);
  readonly selection = signal<Venue[]>([]);
  readonly exporting = signal(false);

  /** Phones default to the card view; the switch overrides it from then on.
      Written mobile-first: the media query asks for the wide layout. */
  private readonly isWide = toSignal(
    this.breakpoints.observe('(min-width: 40rem)').pipe(map((state) => state.matches)),
    { initialValue: this.breakpoints.isMatched('(min-width: 40rem)') },
  );
  private readonly isCompact = computed(() => !this.isWide());
  private readonly viewOverride = signal<VenueView | null>(null);
  readonly view = computed<VenueView>(
    () => this.viewOverride() ?? (this.isCompact() ? 'cards' : 'table'),
  );

  protected readonly viewOptions = computed(() => {
    this.langChanged();
    return [
      {
        label: this.translate.instant('view.table'),
        value: 'table' as VenueView,
        icon: 'pi pi-table',
      },
      {
        label: this.translate.instant('view.cards'),
        value: 'cards' as VenueView,
        icon: 'pi pi-th-large',
      },
    ];
  });

  readonly filtersActive = computed(
    () => !!this.search().trim() || this.filterType() !== null || this.filterMinCapacity() !== null,
  );

  readonly typeFilterKey = computed(() => {
    const type = this.filterType();
    return type === VenueType.Lab
      ? 'venues.lab'
      : type === VenueType.LectureHall
        ? 'venues.lectureHall'
        : type === VenueType.Classroom
          ? 'venues.classroom'
          : null;
  });

  constructor() {
    // Any filter change → first page + reload list and counters.
    effect(() => {
      this.search();
      this.filterType();
      this.filterMinCapacity();
      untracked(() => {
        this.page.set(1);
        this.selection.set([]);
        this.load();
        this.loadStats();
      });
    });
  }

  /** The three filters, in the shape the API expects. */
  private filterQuery() {
    return {
      searchTerm: this.search().trim() || undefined,
      venueType: this.filterType() ?? undefined,
      minCapacity: this.filterMinCapacity() ?? undefined,
    };
  }

  loadStats() {
    this.statsLoading.set(true);
    this.api.stats(this.filterQuery()).subscribe({
      next: (stats) => {
        this.stats.set(stats);
        this.statsLoading.set(false);
      },
      error: () => this.statsLoading.set(false),
    });
  }

  load() {
    this.loading.set(true);
    this.api
      .list({ ...this.filterQuery(), page: this.page(), pageSize: this.pageSize() })
      .subscribe({
        next: (paged) => {
          // Deleting the last row of the last page → avoid an empty page.
          if (paged.items.length === 0 && this.page() > 1) {
            this.page.update((page) => page - 1);
            this.load();
            return;
          }
          this.totalCount.set(paged.pagination.totalCount);
          this.items.set(paged.items);
          this.loading.set(false);
        },
        error: () => this.loading.set(false),
      });
  }

  /** Reload list + counters after a mutation. */
  private refresh() {
    this.selection.set([]);
    this.load();
    this.loadStats();
  }

  /** Clicking a counter toggles its type filter. */
  toggleTypeFilter(type: VenueType) {
    this.filterType.update((current) => (current === type ? null : type));
  }

  clearFilters() {
    this.search.set('');
    this.filterType.set(null);
    this.filterMinCapacity.set(null);
  }

  onPageChange(event: PaginatorState) {
    const pageSize = event.rows ?? this.pageSize();
    const page = Math.floor((event.first ?? 0) / Math.max(pageSize, 1)) + 1;
    if (page === this.page() && pageSize === this.pageSize()) return;
    this.pageSize.set(pageSize);
    this.page.set(page);
    this.selection.set([]);
    this.load();
  }

  openCreate() {
    this.editing.set(null);
    this.prefill.set(null);
    this.showModal.set(true);
  }

  openEdit(row: Venue) {
    this.editing.set(row);
    this.prefill.set(null);
    this.showModal.set(true);
  }

  /** "Duplicate" opens the create dialog filled from the picked row. */
  duplicate(row: Venue) {
    this.editing.set(null);
    this.prefill.set({
      ...row,
      // Names are unique on the server, so a copy needs a distinguishable one.
      name: this.translate.instant('venues.duplicateName', { name: row.name }),
    });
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

    const editing = this.editing();
    const request: Observable<unknown> = editing
      ? this.api.update(editing.id, payload)
      : this.api.create(payload);

    this.saving.set(true);
    request.subscribe({
      next: () => {
        this.saving.set(false);
        this.showModal.set(false);
        this.toast.success(
          this.translate.instant(editing ? 'venues.updated' : 'venues.created'),
        );
        this.refresh();
      },
      error: () => this.saving.set(false),
    });
  }

  askDelete(row: Venue) {
    this.confirmDelete([row.id], 'venues.deleteOne', { name: row.name });
  }

  askDeleteSelected() {
    const ids = this.selection().map((row) => row.id);
    if (!ids.length) return;
    this.confirmDelete(ids, 'venues.deleteMany', { count: ids.length });
  }

  private confirmDelete(ids: string[], messageKey: string, params: Record<string, string | number>) {
    this.confirmation.confirm({
      header: this.translate.instant('venues.deleteTitle'),
      message: this.translate.instant(messageKey, params),
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: this.translate.instant('common.confirmYes'),
      rejectLabel: this.translate.instant('common.cancel'),
      acceptButtonStyleClass: 'p-button-danger',
      rejectButtonStyleClass: 'p-button-text',
      accept: () => this.runDelete(ids),
    });
  }

  private runDelete(ids: string[]) {
    forkJoin(ids.map((id) => this.api.delete(id))).subscribe({
      next: () => {
        this.toast.success(
          ids.length > 1
            ? this.translate.instant('venues.deletedMany', { count: ids.length })
            : this.translate.instant('venues.deleted'),
        );
        this.refresh();
      },
    });
  }

  /** Exports every row that matches the current filters, not just this page. */
  exportCsv() {
    if (this.exporting()) return;
    this.exporting.set(true);

    this.api.list({ ...this.filterQuery(), page: 1, pageSize: 1000 }).subscribe({
      next: (paged) => {
        this.downloadCsv(paged.items);
        this.exporting.set(false);
      },
      error: () => this.exporting.set(false),
    });
  }

  private downloadCsv(rows: Venue[]) {
    // The i18n value is an array of column titles, so it is not a plain string.
    const columns = this.translate.instant('venues.csv.header') as unknown as string[];

    const lines = rows.map((row) => {
      const lab = row.labDetails;
      return [
        row.name,
        this.translate.instant(this.typeKey(row.venueType)),
        row.building ?? '',
        row.floor ?? '',
        row.capacity,
        lab?.computersCount ?? '',
        lab?.hasProjector ? this.translate.instant('common.yes') : this.translate.instant('common.no'),
        lab?.hasInternet ? this.translate.instant('common.yes') : this.translate.instant('common.no'),
        lab?.notes ?? '',
      ];
    });

    const csv = [columns, ...lines]
      .map((line) => line.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      .join('\r\n');

    const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = this.doc.createElement('a');
    anchor.href = url;
    anchor.download = `venues-${new Date().toISOString().slice(0, 10)}.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  private typeKey(type: VenueType) {
    return type === VenueType.Lab
      ? 'venues.lab'
      : type === VenueType.LectureHall
        ? 'venues.lectureHall'
        : 'venues.classroom';
  }
}
