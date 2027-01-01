import { BreakpointObserver } from '@angular/cdk/layout';
import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { toSignal } from '@angular/core/rxjs-interop';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Paginator, PaginatorState } from '@openng/optimus-ui/paginator';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { Skeleton } from '@openng/optimus-ui/skeleton';
import { LoadingPanelComponent } from '../../../../shared/loading/loading-panel.component';
import { Tooltip } from '@openng/optimus-ui/tooltip';
import { EMPTY, expand, map, forkJoin, reduce, type Observable } from 'rxjs';
import { HasPermissionDirective } from '../../../../core/auth/has-permission.directive';
import { AppPermissions } from '../../../../core/auth/permissions';
import { UserType } from '../../../../core/auth/user-type';
import { CsvExportService } from '../../../../shared/csv/csv-export.service';
import {
  UserFormModalComponent,
  UserFormValue,
} from '../../components/user-form-modal/user-form-modal.component';
import { UserPasswordModalComponent } from '../../components/user-password-modal/user-password-modal.component';
import { UsersImportModalComponent } from '../../components/users-import-modal/users-import-modal.component';
import { UserRolesModalComponent } from '../../components/user-roles-modal/user-roles-modal.component';
import { UsersCardsComponent } from '../../components/users-cards/users-cards.component';
import { UsersFiltersComponent } from '../../components/users-filters/users-filters.component';
import { UsersStatsComponent } from '../../components/users-stats/users-stats.component';
import { UsersTableComponent } from '../../components/users-table/users-table.component';
import { Role, User, UserStats } from '../../models/user.models';
import { RolesService } from '../../services/roles.service';
import { UsersService } from '../../services/users.service';
import { ConfirmationService } from '@openng/optimus-ui/api';
import { ConfirmDialog } from '@openng/optimus-ui/confirmdialog';
import { HotToastService } from '@ngxpert/hot-toast';

type UserView = 'table' | 'cards';

@Component({
  selector: 'app-users-list',
  imports: [LoadingPanelComponent, 
    FormsModule,
    TranslatePipe,
    HasPermissionDirective,
    ButtonDirective,
    Paginator,
    SelectButton,
    Skeleton,
    Tooltip,
    UsersStatsComponent,
    UsersFiltersComponent,
    UsersTableComponent,
    UsersCardsComponent,
    UserFormModalComponent,
    UserRolesModalComponent,
    UserPasswordModalComponent,
    UsersImportModalComponent,
    ConfirmDialog,
  ],
  providers: [ConfirmationService],
  templateUrl: './users-list.component.html',
})
export class UsersListComponent {
  private readonly api = inject(UsersService);
  private readonly rolesApi = inject(RolesService);
  private readonly translate = inject(TranslateService);
  private readonly breakpoints = inject(BreakpointObserver);
  private readonly confirmation = inject(ConfirmationService);
  private readonly toast = inject(HotToastService);
  /** True while a delete is in flight, so a double tap cannot send two. */
  readonly deleting = signal(false);
  private readonly csv = inject(CsvExportService);

  /** Labels are resolved with `instant`, so re-run when a file lands. */
  private readonly langChanged = toSignal(this.translate.onLangChange, { initialValue: null });

  readonly P = AppPermissions;
  readonly UserType = UserType;

  readonly items = signal<User[]>([]);
  readonly roles = signal<Role[]>([]);
  readonly selection = signal<User[]>([]);
  readonly loading = signal(false);
  readonly search = signal('');
  readonly filterRole = signal<string | null>(null);
  readonly filterUserType = signal<UserType | null>(null);
  readonly filterActive = signal<boolean | null>(null);
  readonly page = signal(1);
  readonly pageSize = signal(10);
  readonly totalCount = signal(0);
  readonly stats = signal<UserStats | null>(null);
  readonly statsLoading = signal(false);
  readonly bulkSaving = signal(false);
  readonly showModal = signal(false);
  readonly editing = signal<User | null>(null);
  readonly saving = signal(false);

  readonly showRolesModal = signal(false);
  readonly rolesTarget = signal<User | null>(null);
  readonly selectedRoles = signal<string[]>([]);
  readonly rolesSaving = signal(false);

  readonly showPasswordModal = signal(false);
  readonly passwordTarget = signal<User | null>(null);
  readonly passwordSaving = signal(false);
  readonly showImportModal = signal(false);

  /** Phones default to the card view; the switch overrides it from then on. */
  private readonly isWide = toSignal(
    this.breakpoints.observe('(min-width: 40rem)').pipe(map((state) => state.matches)),
    { initialValue: this.breakpoints.isMatched('(min-width: 40rem)') },
  );
  protected readonly viewOverride = signal<UserView | null>(null);
  readonly view = computed<UserView>(
    () => this.viewOverride() ?? (this.isWide() ? 'table' : 'cards'),
  );

  protected readonly viewOptions = computed(() => {
    this.langChanged();
    return [
      {
        label: this.translate.instant('view.table'),
        value: 'table' as UserView,
        icon: 'pi pi-table',
      },
      {
        label: this.translate.instant('view.cards'),
        value: 'cards' as UserView,
        icon: 'pi pi-th-large',
      },
    ];
  });

  readonly filtersActive = computed(
    () =>
      !!this.search().trim() ||
      this.filterRole() !== null ||
      this.filterUserType() !== null ||
      this.filterActive() !== null,
  );

  readonly typeFilterKey = computed(() => {
    const type = this.filterUserType();
    return type === null ? null : this.typeKey(type);
  });

  readonly statusFilterKey = computed(() => {
    const active = this.filterActive();
    return active === null ? null : active ? 'users.active' : 'users.inactive';
  });

  constructor() {
    this.rolesApi.list().subscribe({ next: (r) => this.roles.set(r) });
    this.loadStats();
    effect(() => {
      this.search();
      this.filterRole();
      this.filterUserType();
      this.filterActive();
      untracked(() => {
        this.page.set(1);
        this.selection.set([]);
        this.load();
      });
    });
  }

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

  refresh() {
    this.selection.set([]);
    this.load();
    this.loadStats();
  }

  toggleTypeFilter(type: UserType) {
    this.filterUserType.update((v) => (v === type ? null : type));
  }

  clearFilters() {
    this.search.set('');
    this.filterRole.set(null);
    this.filterUserType.set(null);
    this.filterActive.set(null);
  }

  load() {
    this.loading.set(true);
    this.api
      .list({
        searchTerm: this.search(),
        roleName: this.filterRole(),
        userType: this.filterUserType(),
        isActive: this.filterActive(),
        page: this.page(),
        pageSize: this.pageSize(),
      })
      .subscribe({
        next: (paged) => {
          // Deleting the last row of the last page → avoid an empty page.
          if (paged.items.length === 0 && this.page() > 1) {
            this.page.update((page) => page - 1);
            this.load();
            return;
          }
          this.items.set(paged.items);
          this.totalCount.set(paged.pagination.totalCount);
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
    this.selection.set([]);
    this.load();
  }

  /** Exports every user that matches the current filters, fetching beyond this page. */
  exportCsv() {
    const headers = [
      'users.name',
      'users.email',
      'users.universityCode',
      'users.rolesLabel',
      'users.status',
    ].map((key) => this.translate.instant(key));

    const filter = {
      searchTerm: this.search(),
      roleName: this.filterRole(),
      userType: this.filterUserType(),
      isActive: this.filterActive(),
    };

    this.api
      .list({ ...filter, page: 1, pageSize: 1000 })
      .pipe(
        expand((paged) =>
          paged.pagination.hasNextPage
            ? this.api.list({
                ...filter,
                page: paged.pagination.pageNumber + 1,
                pageSize: 1000,
              })
            : EMPTY,
        ),
        reduce((rows, paged) => [...rows, ...paged.items], [] as User[]),
      )
      .subscribe({
        next: (rows) =>
          this.csv.download(
            'users',
            headers,
            rows.map((row) => [
              row.name,
              row.email,
              row.universityCode ?? '',
              row.roles.join(', '),
              this.translate.instant(row.isActive ? 'users.active' : 'users.inactive'),
            ]),
          ),
      });
  }

  openCreate() {
    this.editing.set(null);
    this.showModal.set(true);
  }

  openImport() {
    this.showImportModal.set(true);
  }

  openEdit(row: User) {
    this.editing.set(row);
    this.showModal.set(true);
  }

  closeModal() {
    this.showModal.set(false);
  }

  submit(value: UserFormValue) {
    if (this.saving()) return;
    const editing = this.editing();
    this.saving.set(true);
    const req: Observable<unknown> = editing
      ? this.api.update(editing.id, {
          name: value.name.trim(),
          universityCode: value.universityCode.trim() || null,
          userType: value.userType,
        })
      : this.api.create({
          name: value.name.trim(),
          email: value.email.trim(),
          password: value.password,
          roleName: value.roleName,
          userType: value.userType,
          universityCode: value.universityCode.trim() || null,
        });
    req.subscribe({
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

  openRoles(row: User) {
    this.rolesTarget.set(row);
    this.selectedRoles.set([...row.roles]);
    this.showRolesModal.set(true);
  }

  saveRoles(selected: string[]) {
    const target = this.rolesTarget();
    if (!target || this.rolesSaving() || selected.length === 0) return;
    this.rolesSaving.set(true);
    this.api.setRoles(target.id, selected).subscribe({
      next: () => {
        this.rolesSaving.set(false);
        this.showRolesModal.set(false);
        this.refresh();
      },
      error: () => {
        this.rolesSaving.set(false);
      },
    });
  }

  openPassword(row: User) {
    this.passwordTarget.set(row);
    this.showPasswordModal.set(true);
  }

  savePassword(newPassword: string) {
    const target = this.passwordTarget();
    if (!target || this.passwordSaving()) return;
    this.passwordSaving.set(true);
    this.api.resetPassword(target.id, newPassword).subscribe({
      next: () => {
        this.passwordSaving.set(false);
        this.showPasswordModal.set(false);
      },
      error: () => {
        this.passwordSaving.set(false);
      },
    });
  }

  /**
   * Deleting an account is not deactivating it: this frees the email and the university code so
   * the same person can be added again, and it cannot be undone from the screen. The dialog says
   * whose account it is, because the row's name is the only thing between a slip and a lost login.
   */
  askDelete(row: User) {
    this.confirmation.confirm({
      header: this.translate.instant('users.deleteTitle'),
      message: this.translate.instant('users.deleteConfirm', {
        name: row.name,
        email: row.email,
      }),
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: this.translate.instant('users.deleteAccount'),
      rejectLabel: this.translate.instant('common.cancel'),
      acceptButtonStyleClass: 'p-button-danger',
      rejectButtonStyleClass: 'p-button-text',
      accept: () => this.deleteUser(row),
    });
  }

  private deleteUser(row: User) {
    if (this.deleting()) return;
    this.deleting.set(true);
    this.api.delete(row.id).subscribe({
      next: () => {
        this.deleting.set(false);
        this.toast.success(this.translate.instant('users.deleted', { name: row.name }));
        this.refresh();
      },
      error: () => {
        this.deleting.set(false);
        this.toast.error(this.translate.instant('users.deleteFailed'));
      },
    });
  }

  toggleActive(row: User) {
    const call = row.isActive ? this.api.deactivate(row.id) : this.api.activate(row.id);
    call.subscribe({
      next: () => this.refresh(),
    });
  }

  /** Bulk activate/deactivate; rows already in the target state are skipped. */
  toggleSelected(active: boolean) {
    const ids = this.selection()
      .filter((user) => user.isActive !== active)
      .map((user) => user.id);
    if (ids.length === 0 || this.bulkSaving()) return;

    this.bulkSaving.set(true);
    forkJoin(ids.map((id) => (active ? this.api.activate(id) : this.api.deactivate(id)))).subscribe(
      {
        next: () => {
          this.bulkSaving.set(false);
          this.refresh();
        },
        error: () => {
          this.bulkSaving.set(false);
        },
      },
    );
  }

  private typeKey(type: UserType) {
    return type === UserType.Student
      ? 'users.userTypes.student'
      : type === UserType.Professor
        ? 'users.userTypes.professor'
        : 'users.userTypes.teachingAssistant';
  }
}
