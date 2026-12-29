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
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { Skeleton } from '@openng/optimus-ui/skeleton';
import { LoadingPanelComponent } from '../../../../shared/loading/loading-panel.component';
import { Tooltip } from '@openng/optimus-ui/tooltip';
import { map, type Observable } from 'rxjs';
import { HasPermissionDirective } from '../../../../core/auth/has-permission.directive';
import { AppPermissions } from '../../../../core/auth/permissions';
import { CsvExportService } from '../../../../shared/csv/csv-export.service';
import { RoleCardsComponent } from '../../components/role-cards/role-cards.component';
import {
  RoleFormModalComponent,
  RoleFormValue,
} from '../../components/role-form-modal/role-form-modal.component';
import { RolePermissionsModalComponent } from '../../components/role-permissions-modal/role-permissions-modal.component';
import { RoleTableComponent } from '../../components/role-table/role-table.component';
import { Role } from '../../models/role.models';
import { RolesManageService } from '../../services/roles-manage.service';

type RoleView = 'table' | 'cards';

/**
 * Roles screen. Owns the query, the client-side page, both dialogs and the
 * delete confirmation; the table and card children only render and report.
 */
@Component({
  selector: 'app-roles-list',
  imports: [LoadingPanelComponent, 
    FormsModule,
    TranslatePipe,
    HasPermissionDirective,
    ButtonDirective,
    ConfirmDialog,
    IconField,
    InputIcon,
    InputText,
    Paginator,
    SelectButton,
    Skeleton,
    Tooltip,
    RoleTableComponent,
    RoleCardsComponent,
    RoleFormModalComponent,
    RolePermissionsModalComponent,
  ],
  templateUrl: './roles-list.component.html',
  // Optimus' confirmation service is not `providedIn: 'root'`; scoping it to
  // this page keeps the dialog and its state local.
  providers: [ConfirmationService],
})
export class RolesListComponent {
  private readonly api = inject(RolesManageService);
  private readonly translate = inject(TranslateService);
  private readonly confirmation = inject(ConfirmationService);
  private readonly breakpoints = inject(BreakpointObserver);
  private readonly csv = inject(CsvExportService);

  /** Labels are resolved with `instant`, so re-run when a file lands. */
  private readonly langChanged = toSignal(this.translate.onLangChange, { initialValue: null });

  readonly P = AppPermissions;

  readonly items = signal<Role[]>([]);
  readonly loading = signal(false);
  readonly search = signal('');
  readonly page = signal(1);
  readonly pageSize = signal(10);

  readonly showModal = signal(false);
  readonly editing = signal<Role | null>(null);
  readonly saving = signal(false);

  readonly showPermsModal = signal(false);
  readonly permsTarget = signal<Role | null>(null);

  /** Phones default to the card view; the switch overrides it from then on. */
  private readonly isWide = toSignal(
    this.breakpoints.observe('(min-width: 40rem)').pipe(map((state) => state.matches)),
    { initialValue: this.breakpoints.isMatched('(min-width: 40rem)') },
  );
  protected readonly viewOverride = signal<RoleView | null>(null);
  readonly view = computed<RoleView>(
    () => this.viewOverride() ?? (this.isWide() ? 'table' : 'cards'),
  );

  protected readonly viewOptions = computed(() => {
    this.langChanged();
    return [
      {
        label: this.translate.instant('view.table'),
        value: 'table' as RoleView,
        icon: 'pi pi-table',
      },
      {
        label: this.translate.instant('view.cards'),
        value: 'cards' as RoleView,
        icon: 'pi pi-th-large',
      },
    ];
  });

  readonly filtersActive = computed(() => !!this.search().trim());

  /** The list is not paged by the API, so one page is a slice of the rows. */
  readonly pagedItems = computed(() => {
    const start = (this.page() - 1) * this.pageSize();
    return this.items().slice(start, start + this.pageSize());
  });

  constructor() {
    effect(() => {
      this.search();
      untracked(() => {
        this.page.set(1);
        this.load();
      });
    });
  }

  load() {
    this.loading.set(true);
    this.api.list(this.search() || undefined).subscribe({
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

  refresh() {
    this.load();
  }

  clearFilters() {
    this.search.set('');
  }

  onPageChange(event: PaginatorState) {
    const pageSize = event.rows ?? this.pageSize();
    const page = Math.floor((event.first ?? 0) / Math.max(pageSize, 1)) + 1;
    if (page === this.page() && pageSize === this.pageSize()) return;
    this.pageSize.set(pageSize);
    this.page.set(page);
  }

  /** Exports every role that matches the current search, not just this page. */
  exportCsv() {
    const headers = ['roles.name', 'roles.description', 'roles.users', 'roles.permissions'].map(
      (key) => this.translate.instant(key),
    );

    this.csv.download(
      'roles',
      headers,
      this.items().map((row) => [
        row.name,
        row.description ?? '',
        row.usersCount,
        row.permissionsCount,
      ]),
    );
  }

  openCreate() {
    this.editing.set(null);
    this.showModal.set(true);
  }

  openEdit(row: Role) {
    this.editing.set(row);
    this.showModal.set(true);
  }

  closeModal() {
    this.showModal.set(false);
  }

  submit(value: RoleFormValue) {
    if (this.saving()) return;
    const payload = {
      name: value.name.trim(),
      description: value.description.trim() || null,
    };
    const editing = this.editing();
    this.saving.set(true);
    const request: Observable<unknown> = editing
      ? this.api.update(editing.id, payload)
      : this.api.create(payload);
    request.subscribe({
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

  askDelete(row: Role) {
    this.confirmation.confirm({
      header: this.translate.instant('roles.deleteTitle'),
      message: this.translate.instant('roles.deleteOne', { name: row.name }),
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: this.translate.instant('common.confirmYes'),
      rejectLabel: this.translate.instant('common.cancel'),
      acceptButtonStyleClass: 'p-button-danger',
      rejectButtonStyleClass: 'p-button-text',
      accept: () => this.runDelete(row),
    });
  }

  private runDelete(row: Role) {
    this.api.delete(row.id).subscribe({ next: () => this.refresh() });
  }

  openPermissions(row: Role) {
    this.permsTarget.set(row);
    this.showPermsModal.set(true);
  }
}
