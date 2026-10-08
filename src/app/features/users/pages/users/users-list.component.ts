import { Component, HostListener, inject, signal } from '@angular/core';
import type { Observable } from 'rxjs';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { HasPermissionDirective } from '../../../../core/auth/has-permission.directive';
import { AppPermissions } from '../../../../core/auth/permissions';
import { PagerComponent } from '../../../../shared/pager/pager.component';
import { ViewSwitchComponent } from '../../../../shared/view-switch/view-switch.component';
import {
  UserFormModalComponent,
  UserFormValue,
} from '../../components/user-form-modal/user-form-modal.component';
import { UserPasswordModalComponent } from '../../components/user-password-modal/user-password-modal.component';
import { UserRolesModalComponent } from '../../components/user-roles-modal/user-roles-modal.component';
import { UsersCardsComponent } from '../../components/users-cards/users-cards.component';
import { UsersFiltersComponent } from '../../components/users-filters/users-filters.component';
import { UsersTableComponent } from '../../components/users-table/users-table.component';
import { Role, User } from '../../models/user.models';
import { UserType } from '../../../../core/auth/user-type';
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
    UserFormModalComponent,
    UserRolesModalComponent,
    UserPasswordModalComponent,
  ],
  templateUrl: './users-list.component.html',
  styleUrl: './users-list.component.css',
})
export class UsersListComponent {
  private readonly api = inject(UsersService);
  private readonly rolesApi = inject(RolesService);
  private readonly translate = inject(TranslateService);
  readonly view = signal<'auto' | 'table' | 'cards'>('auto');
  readonly P = AppPermissions;

  readonly items = signal<User[]>([]);
  readonly roles = signal<Role[]>([]);
  readonly loading = signal(false);
  readonly search = signal('');
  readonly filterRole = signal('');
  readonly filterUserType = signal('');
  readonly filterActive = signal('');
  readonly page = signal(1);
  readonly pageSize = signal(10);
  readonly totalCount = signal(0);
  readonly totalPages = signal(1);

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

  readonly openMenuId = signal<string | null>(null);

  @HostListener('document:click')
  closeMenu(): void {
    this.openMenuId.set(null);
  }

  @HostListener('document:keydown.escape')
  closeMenuOnEscape(): void {
    this.openMenuId.set(null);
  }

  toggleMenu(id: string): void {
    this.openMenuId.update((v) => (v === id ? null : id));
  }

  constructor() {
    this.rolesApi.list().subscribe({ next: (r) => this.roles.set(r) });
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.api
      .list({
        searchTerm: this.search() || undefined,
        roleName: this.filterRole() || undefined,
        userType:
          this.filterUserType() === '' ? undefined : (Number(this.filterUserType()) as UserType),
        isActive: this.filterActive() === '' ? undefined : this.filterActive() === 'true',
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

  onSearch(value: string): void {
    this.search.set(value);
    this.page.set(1);
    this.load();
  }

  onFilterRole(value: string): void {
    this.filterRole.set(value);
    this.page.set(1);
    this.load();
  }

  onFilterUserType(value: string): void {
    this.filterUserType.set(value);
    this.page.set(1);
    this.load();
  }

  onFilterActive(value: string): void {
    this.filterActive.set(value);
    this.page.set(1);
    this.load();
  }

  prevPage(): void {
    if (this.page() > 1) {
      this.page.update((p) => p - 1);
      this.load();
    }
  }

  nextPage(): void {
    if (this.page() < this.totalPages()) {
      this.page.update((p) => p + 1);
      this.load();
    }
  }

  openCreate(): void {
    this.editing.set(null);
    this.showModal.set(true);
  }

  openEdit(row: User): void {
    this.openMenuId.set(null);
    this.editing.set(row);
    this.showModal.set(true);
  }

  closeModal(): void {
    this.showModal.set(false);
  }

  submit(value: UserFormValue): void {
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
        this.load();
      },
      error: (err) => {
        this.saving.set(false);
      },
    });
  }

  openRoles(row: User): void {
    this.openMenuId.set(null);
    this.rolesTarget.set(row);
    this.selectedRoles.set([...row.roles]);
    this.showRolesModal.set(true);
  }

  saveRoles(selected: string[]): void {
    const target = this.rolesTarget();
    if (!target || this.rolesSaving() || selected.length === 0) return;
    this.rolesSaving.set(true);
    this.api.setRoles(target.id, selected).subscribe({
      next: () => {
        this.rolesSaving.set(false);
        this.showRolesModal.set(false);
        this.load();
      },
      error: (err) => {
        this.rolesSaving.set(false);
      },
    });
  }

  openPassword(row: User): void {
    this.openMenuId.set(null);
    this.passwordTarget.set(row);
    this.showPasswordModal.set(true);
  }

  savePassword(newPassword: string): void {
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

  toggleActive(row: User): void {
    this.openMenuId.set(null);
    const call = row.isActive ? this.api.deactivate(row.id) : this.api.activate(row.id);
    call.subscribe({
      next: () => this.load(),
    });
  }
}
