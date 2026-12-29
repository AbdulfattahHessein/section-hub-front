import { BreakpointObserver } from '@angular/cdk/layout';
import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Paginator, PaginatorState } from '@openng/optimus-ui/paginator';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { Skeleton } from '@openng/optimus-ui/skeleton';
import { LoadingPanelComponent } from '../../../../shared/loading/loading-panel.component';
import { Tooltip } from '@openng/optimus-ui/tooltip';
import { map } from 'rxjs';
import { CsvExportService } from '../../../../shared/csv/csv-export.service';
import { PERMISSION_RESOURCE_KEYS } from '../../../../shared/pipes/permission-resource.pipe';
import { PermissionCardsComponent } from '../../components/permission-cards/permission-cards.component';
import { PermissionFiltersComponent } from '../../components/permission-filters/permission-filters.component';
import {
  PermissionFormModalComponent,
  PermissionFormValue,
} from '../../components/permission-form-modal/permission-form-modal.component';
import { PermissionTableComponent } from '../../components/permission-table/permission-table.component';
import { Permission, PermissionStats } from '../../models/role.models';
import { PermissionsService } from '../../services/permissions.service';

type PermissionView = 'table' | 'cards';

/**
 * Permissions screen. The counters double as action filters; the list itself
 * is paged in the browser because the API returns every row.
 */
@Component({
  selector: 'app-permissions-list',
  imports: [LoadingPanelComponent, 
    FormsModule,
    TranslatePipe,
    ButtonDirective,
    Paginator,
    SelectButton,
    Skeleton,
    Tooltip,
    PermissionFiltersComponent,
    PermissionTableComponent,
    PermissionCardsComponent,
    PermissionFormModalComponent,
  ],
  templateUrl: './permissions-list.component.html',
})
export class PermissionsListComponent {
  private readonly api = inject(PermissionsService);
  private readonly translate = inject(TranslateService);
  private readonly breakpoints = inject(BreakpointObserver);
  private readonly csv = inject(CsvExportService);

  /** Labels are resolved with `instant`, so re-run when a file lands. */
  private readonly langChanged = toSignal(this.translate.onLangChange, { initialValue: null });

  readonly items = signal<Permission[]>([]);
  readonly loading = signal(false);
  readonly search = signal('');
  readonly filterResource = signal<string | null>(null);
  readonly filterAction = signal<string | null>(null);
  readonly resources = signal<string[]>([]);
  readonly page = signal(1);
  readonly pageSize = signal(10);

  readonly stats = signal<PermissionStats | null>(null);
  readonly statsLoading = signal(false);

  readonly showModal = signal(false);
  readonly editing = signal<Permission | null>(null);
  readonly saving = signal(false);

  /** Phones default to the card view; the switch overrides it from then on. */
  private readonly isWide = toSignal(
    this.breakpoints.observe('(min-width: 40rem)').pipe(map((state) => state.matches)),
    { initialValue: this.breakpoints.isMatched('(min-width: 40rem)') },
  );
  protected readonly viewOverride = signal<PermissionView | null>(null);
  readonly view = computed<PermissionView>(
    () => this.viewOverride() ?? (this.isWide() ? 'table' : 'cards'),
  );

  protected readonly viewOptions = computed(() => {
    this.langChanged();
    return [
      {
        label: this.translate.instant('view.table'),
        value: 'table' as PermissionView,
        icon: 'pi pi-table',
      },
      {
        label: this.translate.instant('view.cards'),
        value: 'cards' as PermissionView,
        icon: 'pi pi-th-large',
      },
    ];
  });

  readonly filtersActive = computed(
    () => !!this.search().trim() || this.filterResource() !== null || this.filterAction() !== null,
  );

  readonly resourceFilterKey = computed(() => {
    const resource = this.filterResource();
    return resource ? (PERMISSION_RESOURCE_KEYS[resource] ?? null) : null;
  });

  readonly actionFilterKey = computed(() => {
    const action = this.filterAction();
    return action ? `roles.stats.${action}` : null;
  });

  /** One page is a slice of the rows the API returned. */
  readonly pagedItems = computed(() => {
    const start = (this.page() - 1) * this.pageSize();
    return this.items().slice(start, start + this.pageSize());
  });

  constructor() {
    this.loadStats();
    effect(() => {
      this.search();
      this.filterResource();
      this.filterAction();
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

  /** Counters cover all permissions, so filters never affect them — they refresh on their own. */
  loadStats() {
    this.statsLoading.set(true);
    this.api.stats().subscribe({
      next: (stats) => {
        this.stats.set(stats);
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

  /** Clicking a counter toggles its action filter. */
  toggleActionFilter(action: string) {
    this.filterAction.update((value) => (value === action ? null : action));
  }

  clearFilters() {
    this.search.set('');
    this.filterResource.set(null);
    this.filterAction.set(null);
  }

  load() {
    this.loading.set(true);
    this.api
      .list(
        this.search() || undefined,
        this.filterResource() || undefined,
        this.filterAction() || undefined,
      )
      .subscribe({
        next: (rows) => {
          // The resource dropdown lists every resource, not just the current slice.
          if (!this.filterResource()) {
            this.resources.set([...new Set(rows.map((p) => p.resource))].sort());
          }
          this.items.set(rows);
          const maxPage = Math.max(1, Math.ceil(rows.length / this.pageSize()));
          if (this.page() > maxPage) this.page.set(maxPage);
          this.loading.set(false);
          // Keep the resource filter valid after reload.
          const selected = this.filterResource();
          if (selected && !this.resources().includes(selected)) {
            this.filterResource.set(null);
          }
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

  /** Exports every permission that matches the current filters, not just this page. */
  exportCsv() {
    const headers = ['roles.displayName', 'roles.codeName', 'roles.resource', 'roles.action'].map(
      (key) => this.translate.instant(key),
    );

    this.csv.download(
      'permissions',
      headers,
      this.items().map((row) => [
        row.displayName,
        row.name,
        this.translate.instant(PERMISSION_RESOURCE_KEYS[row.resource] ?? row.resource),
        row.action,
      ]),
    );
  }

  openEdit(row: Permission) {
    this.editing.set(row);
    this.showModal.set(true);
  }

  closeModal() {
    this.showModal.set(false);
  }

  submit(value: PermissionFormValue) {
    const target = this.editing();
    if (!target || this.saving()) return;
    this.saving.set(true);
    this.api.update(target.id, value.displayName, value.resource, value.action).subscribe({
      next: () => {
        this.saving.set(false);
        this.showModal.set(false);
        this.refresh();
      },
      error: () => {
        this.saving.set(false);
      },
    });
  }
}
