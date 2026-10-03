import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { ViewSwitchComponent } from '../../../../shared/view-switch/view-switch.component';
import { HasPermissionDirective } from '../../../../core/auth/has-permission.directive';
import { AppPermissions } from '../../../../core/auth/permissions';
import { extractApiErrorMessage } from '../../../../core/api/api-error';
import { DynamicValidatorMessage } from '../../../../shared/dynamic-error/core/dynamic-validator-message.directive';
import { Role, User } from '../../models/user.models';
import { RolesService } from '../../services/roles.service';
import { UsersService } from '../../services/users.service';

@Component({
  selector: 'app-users-list',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, TranslatePipe, DynamicValidatorMessage, HasPermissionDirective, ViewSwitchComponent],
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
  readonly error = signal<string | null>(null);
  readonly search = signal('');
  readonly filterRole = signal('');
  readonly filterActive = signal('');
  readonly page = signal(1);
  readonly pageSize = signal(10);
  readonly totalCount = signal(0);
  readonly totalPages = signal(1);

  readonly showModal = signal(false);
  readonly editing = signal<User | null>(null);
  readonly saving = signal(false);
  readonly formError = signal<string | null>(null);

  readonly showRolesModal = signal(false);
  readonly rolesTarget = signal<User | null>(null);
  readonly selectedRoles = signal<string[]>([]);
  readonly rolesSaving = signal(false);
  readonly rolesError = signal<string | null>(null);

  readonly showPasswordModal = signal(false);
  readonly passwordTarget = signal<User | null>(null);
  readonly passwordSaving = signal(false);
  readonly passwordError = signal<string | null>(null);

  readonly form = new FormGroup({
    name: new FormControl<string>('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(256)],
    }),
    email: new FormControl<string>('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email, Validators.maxLength(320)],
    }),
    password: new FormControl<string>('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(8), Validators.maxLength(128)],
    }),
    roleName: new FormControl<string>('TA', {
      nonNullable: true,
      validators: [Validators.required],
    }),
    universityCode: new FormControl<string>('', { nonNullable: true }),
  });

  readonly passwordForm = new FormGroup({
    newPassword: new FormControl<string>('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(8), Validators.maxLength(128)],
    }),
  });

  constructor() {
    this.rolesApi.list().subscribe({ next: (r) => this.roles.set(r) });
    // University code is mandatory for enrollable roles (backend rule).
    this.form.controls.roleName.valueChanges.subscribe((role) => {
      const code = this.form.controls.universityCode;
      if (this.roleCanEnroll(role)) {
        code.setValidators([Validators.required, Validators.maxLength(50)]);
      } else {
        code.setValidators([Validators.maxLength(50)]);
      }
      code.updateValueAndValidity();
    });
    this.load();
  }

  roleCanEnroll(name: string | null): boolean {
    return this.roles().some((r) => r.name === name && r.canEnroll);
  }

  roleKey(name: string): string {
    return `users.roles.${name}`;
  }

  isStudent(row: User): boolean {
    return row.roles.some((name) => this.roleCanEnroll(name));
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.api
      .list({
        searchTerm: this.search() || undefined,
        roleName: this.filterRole() || undefined,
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
          this.error.set(this.msg(err));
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
    this.form.reset({ name: '', email: '', password: '', roleName: 'TA', universityCode: '' });
    this.form.controls.email.enable();
    this.form.controls.password.enable();
    this.form.controls.roleName.enable();
    this.formError.set(null);
    this.showModal.set(true);
  }

  openEdit(row: User): void {
    this.editing.set(row);
    this.form.reset({
      name: row.name,
      email: row.email,
      password: '',
      roleName: row.roles[0] ?? 'TA',
      universityCode: row.universityCode ?? '',
    });
    // Backend update supports name + code only; identity fields are fixed.
    this.form.controls.email.disable();
    this.form.controls.password.disable();
    this.form.controls.roleName.disable();
    this.formError.set(null);
    this.showModal.set(true);
  }

  closeModal(): void {
    this.showModal.set(false);
    this.form.controls.email.enable();
    this.form.controls.password.enable();
    this.form.controls.roleName.enable();
  }

  submit(): void {
    if (this.form.invalid || this.saving()) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    this.saving.set(true);
    this.formError.set(null);
    const req = this.editing()
      ? this.api.update(this.editing()!.id, {
          name: v.name.trim(),
          universityCode: v.universityCode.trim() || null,
        })
      : this.api.create({
          name: v.name.trim(),
          email: v.email.trim(),
          password: v.password,
          roleName: v.roleName,
          universityCode: v.universityCode.trim() || null,
        });
    req.subscribe({
      next: () => {
        this.saving.set(false);
        this.showModal.set(false);
        this.form.controls.email.enable();
        this.form.controls.password.enable();
        this.form.controls.roleName.enable();
        this.load();
      },
      error: (err) => {
        this.formError.set(this.msg(err));
        this.saving.set(false);
      },
    });
  }

  openRoles(row: User): void {
    this.rolesTarget.set(row);
    this.selectedRoles.set([...row.roles]);
    this.rolesError.set(null);
    this.showRolesModal.set(true);
  }

  toggleRole(name: string, checked: boolean): void {
    this.selectedRoles.update((list) =>
      checked ? [...new Set([...list, name])] : list.filter((r) => r !== name),
    );
  }

  saveRoles(): void {
    const target = this.rolesTarget();
    if (!target || this.rolesSaving() || this.selectedRoles().length === 0) return;
    this.rolesSaving.set(true);
    this.rolesError.set(null);
    this.api.setRoles(target.id, this.selectedRoles()).subscribe({
      next: () => {
        this.rolesSaving.set(false);
        this.showRolesModal.set(false);
        this.load();
      },
      error: (err) => {
        this.rolesError.set(this.msg(err));
        this.rolesSaving.set(false);
      },
    });
  }

  openPassword(row: User): void {
    this.passwordTarget.set(row);
    this.passwordForm.reset({ newPassword: '' });
    this.passwordError.set(null);
    this.showPasswordModal.set(true);
  }

  savePassword(): void {
    const target = this.passwordTarget();
    if (!target || this.passwordForm.invalid || this.passwordSaving()) {
      this.passwordForm.markAllAsTouched();
      return;
    }
    this.passwordSaving.set(true);
    this.passwordError.set(null);
    this.api.resetPassword(target.id, this.passwordForm.getRawValue().newPassword).subscribe({
      next: () => {
        this.passwordSaving.set(false);
        this.showPasswordModal.set(false);
      },
      error: (err) => {
        this.passwordError.set(this.msg(err));
        this.passwordSaving.set(false);
      },
    });
  }

  toggleActive(row: User): void {
    const call = row.isActive ? this.api.deactivate(row.id) : this.api.activate(row.id);
    call.subscribe({
      next: () => this.load(),
      error: (err) => this.error.set(this.msg(err)),
    });
  }

  private msg(err: unknown): string {
    const m = extractApiErrorMessage(err);
    return m.startsWith('common.') ? this.translate.instant(m) : m;
  }
}



