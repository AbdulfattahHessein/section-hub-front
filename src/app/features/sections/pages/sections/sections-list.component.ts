import { BreakpointObserver } from '@angular/cdk/layout';
import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { ConfirmationService } from '@openng/optimus-ui/api';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { ConfirmDialog } from '@openng/optimus-ui/confirmdialog';
import { IconField } from '@openng/optimus-ui/iconfield';
import { InputIcon } from '@openng/optimus-ui/inputicon';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Paginator, PaginatorState } from '@openng/optimus-ui/paginator';
import { Select } from '@openng/optimus-ui/select';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { Skeleton } from '@openng/optimus-ui/skeleton';
import { LoadingPanelComponent } from '../../../../shared/loading/loading-panel.component';
import { Tooltip } from '@openng/optimus-ui/tooltip';
import { EMPTY, expand, map, reduce, type Observable } from 'rxjs';
import { AcademicContextService } from '../../../../core/academic/academic-context.service';
import { AuthStore } from '../../../../core/auth/auth.store';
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
import { CsvExportService } from '../../../../shared/csv/csv-export.service';
import { SectionCardsComponent } from '../../components/section-cards/section-cards.component';
import {
  SectionFormModalComponent,
  SectionFormValue,
} from '../../components/section-form-modal/section-form-modal.component';
import { SectionStaffModalComponent } from '../../components/section-staff-modal/section-staff-modal.component';
import { SectionTableComponent } from '../../components/section-table/section-table.component';
import { Section, SectionStats } from '../../models/section.models';
import { SectionsService } from '../../services/sections.service';

type SectionView = 'table' | 'cards';

/**
 * Sections screen. The list is paged by the API (unlike the academic screens),
 * so the paginator drives `page`/`pageSize` and the counters are re-fetched with
 * every filter change; the table and card children only render and report.
 */
@Component({
  selector: 'app-sections-list',

  imports: [LoadingPanelComponent, 
    FormsModule,
    TranslatePipe,
    HasPermissionDirective,
    DisableWhenArchivedDirective,
    ButtonDirective,
    ConfirmDialog,
    IconField,
    InputIcon,
    InputText,
    Paginator,
    Select,
    SelectButton,
    Skeleton,
    Tooltip,
    SectionTableComponent,
    SectionCardsComponent,
    SectionFormModalComponent,
    SectionStaffModalComponent,
  ],
  templateUrl: './sections-list.component.html',
  // Optimus' confirmation service is not `providedIn: 'root'`; scoping it to
  // this page keeps the dialog and its state local.
  providers: [ConfirmationService],
})
export class SectionsListComponent {
  private readonly api = inject(SectionsService);
  private readonly lookup = inject(LookupService);
  private readonly academic = inject(AcademicContextService);
  private readonly auth = inject(AuthStore);
  private readonly translate = inject(TranslateService);
  private readonly confirmation = inject(ConfirmationService);
  private readonly breakpoints = inject(BreakpointObserver);
  private readonly csv = inject(CsvExportService);

  /** Labels are resolved with `instant`, so re-run when a file lands. */
  private readonly langChanged = toSignal(this.translate.onLangChange, { initialValue: null });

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

  // Pagination (server-side).
  readonly page = signal(1);
  readonly pageSize = signal(10);
  readonly totalCount = signal(0);
  readonly totalPages = signal(1);

  readonly stats = signal<SectionStats | null>(null);
  readonly statsLoading = signal(false);

  /**
   * A term with no sections measures nothing: capacity 0, available 0 and 0% of capacity read as
   * real totals, so the tiles show «—» instead of three zeros that add up to nothing.
   */
  readonly hasSections = computed(() => (this.stats()?.total ?? 0) > 0);

  /** Only a reader who can create a section is told to create one. */
  readonly canCreateSection = computed(() => this.auth.has(AppPermissions.sectionsCreate));
  readonly showModal = signal(false);
  readonly editing = signal<Section | null>(null);
  readonly saving = signal(false);

  readonly showStaffModal = signal(false);
  readonly staffTarget = signal<Section | null>(null);

  /** Phones default to the card view; the switch overrides it from then on. */
  private readonly isWide = toSignal(
    this.breakpoints.observe('(min-width: 40rem)').pipe(map((state) => state.matches)),
    { initialValue: this.breakpoints.isMatched('(min-width: 40rem)') },
  );
  protected readonly viewOverride = signal<SectionView | null>(null);
  readonly view = computed<SectionView>(
    () => this.viewOverride() ?? (this.isWide() ? 'table' : 'cards'),
  );

  protected readonly viewOptions = computed(() => {
    this.langChanged();
    return [
      {
        label: this.translate.instant('view.table'),
        value: 'table' as SectionView,
        icon: 'pi pi-table',
      },
      {
        label: this.translate.instant('view.cards'),
        value: 'cards' as SectionView,
        icon: 'pi pi-th-large',
      },
    ];
  });

  readonly offeringOptions = computed(() =>
    this.offerings().map((o) => ({ value: o.id, label: `${o.courseCode} ${o.courseTitle}` })),
  );

  readonly venueOptions = computed(() =>
    this.venues().map((v) => ({ value: v.id, label: v.name })),
  );

  readonly taOptions = computed(() => this.tas().map((t) => ({ value: t.id, label: t.name })));

  protected readonly fullnessOptions = computed(() => {
    this.langChanged();
    return [
      { value: true, label: this.translate.instant('sections.fullness.full') },
      { value: false, label: this.translate.instant('sections.fullness.open') },
    ];
  });

  readonly filtersActive = computed(
    () =>
      !!this.search().trim() ||
      this.filterOfferingId() !== null ||
      this.filterVenueId() !== null ||
      this.filterTAId() !== null ||
      this.filterFull() !== null,
  );

  // Selected-filter labels for the removable chips.
  readonly offeringFilterLabel = computed(
    () => this.offeringOptions().find((o) => o.value === this.filterOfferingId())?.label ?? null,
  );
  readonly venueFilterLabel = computed(
    () => this.venueOptions().find((v) => v.value === this.filterVenueId())?.label ?? null,
  );
  readonly taFilterLabel = computed(
    () => this.taOptions().find((t) => t.value === this.filterTAId())?.label ?? null,
  );
  readonly fullnessFilterLabel = computed(() => {
    this.langChanged();
    const full = this.filterFull();
    if (full === null) return null;
    return this.translate.instant(full ? 'sections.fullness.full' : 'sections.fullness.open');
  });

  constructor() {
    this.lookup
      .people({ userType: UserType.TeachingAssistant })
      .subscribe({ next: (t) => this.tas.set(t) });
    this.lookup.venues().subscribe({ next: (v) => this.venues.set(v) });

    // Course dropdown follows the global term; it does not trigger loading itself.
    effect(() => {
      const t = this.academic.termId();
      this.lookup.offerings(t ? { termId: t } : undefined).subscribe({
        next: (o) => {
          this.offerings.set(o);
          // A stale selection from an old term gets cleared — the filter effect handles loading.
          untracked(() => {
            if (this.filterOfferingId() && !o.some((x) => x.id === this.filterOfferingId())) {
              this.filterOfferingId.set(null);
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
        error: () => {
          this.loading.set(false);
        },
      });
  }

  /** Fill ratio = enrolled count over total capacity. */
  /** Free seats in the filtered set: capacity minus the students already seated. */
  availableSeats() {
    const s = this.stats();
    return Math.max(0, (s?.capacity ?? 0) - (s?.enrolled ?? 0));
  }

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

  onPageChange(event: PaginatorState) {
    const pageSize = event.rows ?? this.pageSize();
    const page = Math.floor((event.first ?? 0) / Math.max(pageSize, 1)) + 1;
    if (page === this.page() && pageSize === this.pageSize()) return;
    this.pageSize.set(pageSize);
    this.page.set(page);
    this.load();
  }

  clearFilters() {
    this.search.set('');
    this.filterOfferingId.set(null);
    this.filterVenueId.set(null);
    this.filterTAId.set(null);
    this.filterFull.set(null);
  }

  /** Exports every section that matches the current filters, fetching beyond this page. */
  exportCsv() {
    const headers = [
      'academic.course',
      'sections.number',
      'sections.slots',
      'sections.capacity',
      'sections.staff',
    ].map((key) => this.translate.instant(key));

    const { courseOfferingId, termId, searchTerm, venueId, tAUserId, isFull } = this.buildFilter();
    const filter = { courseOfferingId, termId, searchTerm, venueId, tAUserId, isFull };
    this.api
      .paged({ ...filter, page: 1, pageSize: 1000 })
      .pipe(
        expand((paged) =>
          paged.pagination.hasNextPage
            ? this.api.paged({
                ...filter,
                page: paged.pagination.pageNumber + 1,
                pageSize: 1000,
              })
            : EMPTY,
        ),
        reduce((rows, paged) => [...rows, ...paged.items], [] as Section[]),
      )
      .subscribe({
        next: (rows) =>
          this.csv.download(
            'sections',
            headers,
            rows.map((row) => [
              `${row.courseCode} — ${row.courseTitle}`,
              row.sectionNumber,
              row.slots
                .map(
                  (slot) =>
                    `${this.translate.instant(this.dayKey(slot.dayOfWeek))} ${slot.startTime}–${slot.endTime} · ${slot.venueName}`,
                )
                .join('; '),
              `${row.enrolled} / ${row.maxCapacity}`,
              row.staff.map((member) => member.tA_Name).join(', '),
            ]),
          ),
      });
  }

  openCreate() {
    this.editing.set(null);
    this.showModal.set(true);
  }

  openEdit(row: Section) {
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
      error: () => {
        this.saving.set(false);
      },
    });
  }

  askDelete(row: Section) {
    this.confirmation.confirm({
      header: this.translate.instant('sections.deleteTitle'),
      message: this.translate.instant('sections.deleteOne', { name: this.sectionLabel(row) }),
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: this.translate.instant('common.confirmYes'),
      rejectLabel: this.translate.instant('common.cancel'),
      acceptButtonStyleClass: 'p-button-danger',
      rejectButtonStyleClass: 'p-button-text',
      accept: () => this.runDelete(row),
    });
  }

  private runDelete(row: Section) {
    this.api.delete(row.id).subscribe({ next: () => this.reloadAll() });
  }

  /** Reload the list and counters (after creating/updating/deleting a section). */
  private reloadAll() {
    this.load();
    this.loadStats();
  }

  openStaff(row: Section) {
    this.staffTarget.set(row);
    this.showStaffModal.set(true);
  }

  /** `CS101 — S1`, used where a row needs a readable name. */
  private sectionLabel(row: Section): string {
    return `${row.courseCode} — ${row.sectionNumber}`;
  }

  /** Translation key of a DayOfWeek number (0-6). */
  private dayKey(day: number): string {
    return (
      [
        'days.sunday',
        'days.monday',
        'days.tuesday',
        'days.wednesday',
        'days.thursday',
        'days.friday',
        'days.saturday',
      ][day] ?? ''
    );
  }
}
