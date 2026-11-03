import { BreakpointObserver } from '@angular/cdk/layout';
import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { IconField } from '@openng/optimus-ui/iconfield';
import { InputIcon } from '@openng/optimus-ui/inputicon';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Paginator, PaginatorState } from '@openng/optimus-ui/paginator';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { Skeleton } from '@openng/optimus-ui/skeleton';
import { Tooltip } from '@openng/optimus-ui/tooltip';
import { map, type Observable } from 'rxjs';
import { AcademicContextService } from '../../../../core/academic/academic-context.service';
import { HasPermissionDirective } from '../../../../core/auth/has-permission.directive';
import { AppPermissions } from '../../../../core/auth/permissions';
import { CsvExportService } from '../../../../shared/csv/csv-export.service';
import { YearCardsComponent } from '../../components/year-cards/year-cards.component';
import {
  YearFormModalComponent,
  YearFormValue,
} from '../../components/year-form-modal/year-form-modal.component';
import { YearTableComponent } from '../../components/year-table/year-table.component';
import { AcademicYear, AcademicYearStats } from '../../models/academic.models';
import { AcademicYearsService } from '../../services/academic-years.service';

type YearView = 'table' | 'cards';

/**
 * Academic years screen. Owns the query, the counters, the client-side page
 * and the form dialog; the table and card children only render and report.
 */
@Component({
  selector: 'app-years-list',

  imports: [
    FormsModule,
    TranslatePipe,
    HasPermissionDirective,
    ButtonDirective,
    IconField,
    InputIcon,
    InputText,
    Paginator,
    SelectButton,
    Skeleton,
    Tooltip,
    YearTableComponent,
    YearCardsComponent,
    YearFormModalComponent,
  ],
  templateUrl: './years-list.component.html',
})
export class YearsListComponent {
  private readonly api = inject(AcademicYearsService);
  private readonly academic = inject(AcademicContextService);
  private readonly translate = inject(TranslateService);
  private readonly breakpoints = inject(BreakpointObserver);
  private readonly csv = inject(CsvExportService);

  /** Labels are resolved with `instant`, so re-run when a file lands. */
  private readonly langChanged = toSignal(this.translate.onLangChange, { initialValue: null });

  readonly P = AppPermissions;

  readonly items = signal<AcademicYear[]>([]);
  readonly loading = signal(false);
  readonly search = signal('');
  readonly filterActive = signal<boolean | null>(null);
  readonly filterArchived = signal<boolean | null>(null);
  readonly stats = signal<AcademicYearStats | null>(null);
  readonly statsLoading = signal(false);
  readonly page = signal(1);
  readonly pageSize = signal(10);

  readonly showModal = signal(false);
  readonly editing = signal<AcademicYear | null>(null);
  readonly saving = signal(false);

  /** Phones default to the card view; the switch overrides it from then on. */
  private readonly isWide = toSignal(
    this.breakpoints.observe('(min-width: 40rem)').pipe(map((state) => state.matches)),
    { initialValue: this.breakpoints.isMatched('(min-width: 40rem)') },
  );
  protected readonly viewOverride = signal<YearView | null>(null);
  readonly view = computed<YearView>(
    () => this.viewOverride() ?? (this.isWide() ? 'table' : 'cards'),
  );

  protected readonly viewOptions = computed(() => {
    this.langChanged();
    return [
      {
        label: this.translate.instant('view.table'),
        value: 'table' as YearView,
        icon: 'pi pi-table',
      },
      {
        label: this.translate.instant('view.cards'),
        value: 'cards' as YearView,
        icon: 'pi pi-th-large',
      },
    ];
  });

  readonly filtersActive = computed(
    () => !!this.search().trim() || this.filterActive() !== null || this.filterArchived() !== null,
  );

  /** The list is not paged by the API, so one page is a slice of the rows. */
  readonly pagedItems = computed(() => {
    const start = (this.page() - 1) * this.pageSize();
    return this.items().slice(start, start + this.pageSize());
  });

  constructor() {
    this.loadStats();
    effect(() => {
      this.search();
      this.filterActive();
      this.filterArchived();
      untracked(() => {
        this.page.set(1);
        this.load();
      });
    });
  }

  share(part: number) {
    const total = this.stats()?.total ?? 0;
    if (!total) return '0%';
    return `${Math.round((part / total) * 100)}%`;
  }

  /** Counters cover all years, so filters never affect them — they refresh on their own. */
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

  /** Reload the list and counters (after any mutation). */
  private refresh() {
    this.load();
    this.loadStats();
  }

  /** Clicking a tile toggles its filter. */
  toggleActiveFilter() {
    this.filterActive.update((v) => (v === true ? null : true));
  }

  toggleArchivedFilter() {
    this.filterArchived.update((v) => (v === true ? null : true));
  }

  clearFilters() {
    this.search.set('');
    this.filterActive.set(null);
    this.filterArchived.set(null);
  }

  load() {
    this.loading.set(true);
    this.api
      .list(this.search() || undefined, {
        isActive: this.filterActive() ?? undefined,
        isArchived: this.filterArchived() ?? undefined,
      })
      .subscribe({
        next: (rows) => {
          this.items.set(rows);
          const maxPage = Math.max(1, Math.ceil(rows.length / this.pageSize()));
          if (this.page() > maxPage) this.page.set(maxPage);
          this.loading.set(false);
        },
        error: () => {
          this.loading.set(false);
        },
      });
  }

  onPageChange(event: PaginatorState) {
    const pageSize = event.rows ?? this.pageSize();
    const page = Math.floor((event.first ?? 0) / Math.max(pageSize, 1)) + 1;
    if (page === this.page() && pageSize === this.pageSize()) return;
    this.pageSize.set(pageSize);
    this.page.set(page);
  }

  /** Exports every row that matches the current filters, not just this page. */
  exportCsv() {
    const headers = [
      'academic.name',
      'academic.startDate',
      'academic.endDate',
      'academic.status',
      'academic.termsCount',
    ].map((key) => this.translate.instant(key));

    this.csv.download(
      'academic-years',
      headers,
      this.items().map((row) => [
        row.name,
        row.startDate.slice(0, 10),
        row.endDate.slice(0, 10),
        row.isActive
          ? this.translate.instant('academic.active')
          : row.isArchived
            ? this.translate.instant('academic.archived')
            : '',
        row.termsCount,
      ]),
    );
  }

  openCreate() {
    this.editing.set(null);
    this.showModal.set(true);
  }

  openEdit(row: AcademicYear) {
    this.editing.set(row);
    this.showModal.set(true);
  }

  closeModal() {
    this.showModal.set(false);
  }

  submit(value: YearFormValue) {
    if (this.saving()) return;
    const payload = {
      name: value.name.trim(),
      startDate: new Date(value.startDate).toISOString(),
      endDate: new Date(value.endDate).toISOString(),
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
        this.academic.reload();
      },
      error: () => {
        this.saving.set(false);
      },
    });
  }

  setActive(row: AcademicYear) {
    this.api.setActive(row.id).subscribe({
      next: () => {
        this.refresh();
        this.academic.reload();
      },
    });
  }

  toggleArchive(row: AcademicYear) {
    const call = row.isArchived ? this.api.unarchive(row.id) : this.api.archive(row.id);
    call.subscribe({
      next: () => {
        this.refresh();
        this.academic.reload();
      },
    });
  }
}
