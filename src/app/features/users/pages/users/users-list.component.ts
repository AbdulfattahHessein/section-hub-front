import { Component, HostListener, effect, inject, signal, untracked } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { type Observable } from 'rxjs';
import { HasPermissionDirective } from '../../../../core/auth/has-permission.directive';
import { AppPermissions } from '../../../../core/auth/permissions';
import { UserType } from '../../../../core/auth/user-type';
import { PagerComponent } from '../../../../shared/pager/pager.component';
import { StatCardComponent } from '../../../../shared/stat-card/stat-card.component';
import { ViewSwitchComponent } from '../../../../shared/view-switch/view-switch.component';
import {
  UserFormModalComponent,
  UserFormValue,
} from '../../components/user-form-modal/user-form-modal.component';
import { UserPasswordModalComponent } from '../../components/user-password-modal/user-password-modal.component';
import { UsersImportModalComponent } from '../../components/users-import-modal/users-import-modal.component';
import { UserRolesModalComponent } from '../../components/user-roles-modal/user-roles-modal.component';
import { UsersCardsComponent } from '../../components/users-cards/users-cards.component';
import { UsersFiltersComponent } from '../../components/users-filters/users-filters.component';
import { UsersTableComponent } from '../../components/users-table/users-table.component';
import { Role, User, UserStats } from '../../models/user.models';
import { RolesService } from '../../services/roles.service';
import { UsersService } from '../../services/users.service';

@Component({
  selector: 'app-users-list',

  imports: [
    TranslatePipe,
    HasPermissionDirective,
    ViewSwitchComponent,
    UsersFiltersComponent,
    UsersTableComponent,
    UsersCardsComponent,
    PagerComponent,
    StatCardComponent,
    UserFormModalComponent,
    UserRolesModalComponent,
    UserPasswordModalComponent,
    UsersImportModalComponent,
  ],
  templateUrl: './users-list.component.html',
  styleUrl: './users-list.component.css',
})
export class UsersListComponent {
  private readonly api = inject(UsersService);
  private readonly rolesApi = inject(RolesService);
  readonly view = signal<'auto' | 'table' | 'cards'>('auto');
  readonly P = AppPermissions;
  readonly UserType = UserType;

  readonly items = signal<User[]>([]);
  readonly roles = signal<Role[]>([]);
  readonly loading = signal(false);
  readonly search = signal('');
  readonly filterRole = signal<string | null>(null);
  readonly filterUserType = signal<UserType | null>(null);
  readonly filterActive = signal<boolean | null>(null);
  readonly page = signal(1);
  readonly pageSize = signal(10);
  readonly totalCount = signal(0);
  readonly totalPages = signal(1);
  readonly stats = signal<UserStats | null>(null);
  readonly statsLoading = signal(false);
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

  readonly openMenuId = signal<string | null>(null);

  share(part: number) {
    const total = this.stats()?.total ?? 0;
    if (!total) return '0%';
    return `${Math.round((part / total) * 100)}%`;
  }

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
    this.rolesApi.list().subscribe({ next: (r) => this.roles.set(r) });
    this.loadStats();
    effect(() => {
      this.search();
      this.filterRole();
      this.filterUserType();
      this.filterActive();
      this.page.set(1);
      untracked(() => this.load());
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
    this.load();
    this.loadStats();
  }

  toggleStatusFilter(active: boolean) {
    this.filterActive.update((v) => (v === active ? null : active));
  }

  toggleTypeFilter(type: UserType) {
    this.filterUserType.update((v) => (v === type ? null : type));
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
          this.items.set(paged.items);
          this.totalCount.set(paged.pagination.totalCount);
          this.totalPages.set(Math.max(paged.pagination.totalPages, 1));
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

  openCreate() {
    this.editing.set(null);
    this.showModal.set(true);
  }

  openImport() {
    this.showImportModal.set(true);
  }

  openEdit(row: User) {
    this.openMenuId.set(null);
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
      error: (err) => {
        this.saving.set(false);
      },
    });
  }

  openRoles(row: User) {
    this.openMenuId.set(null);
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
      error: (err) => {
        this.rolesSaving.set(false);
      },
    });
  }

  openPassword(row: User) {
    this.openMenuId.set(null);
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
      error: (err) => {
        this.passwordSaving.set(false);
      },
    });
  }

  toggleActive(row: User) {
    this.openMenuId.set(null);
    const call = row.isActive ? this.api.deactivate(row.id) : this.api.activate(row.id);
    call.subscribe({
      next: () => this.refresh(),
    });
  }
}
