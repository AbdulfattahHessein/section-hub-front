import { Component, computed, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { ViewSwitchComponent } from '../../../../shared/view-switch/view-switch.component';
import { HasPermissionDirective } from '../../../../core/auth/has-permission.directive';
import { AppPermissions } from '../../../../core/auth/permissions';
import { extractApiErrorMessage } from '../../../../core/api/api-error';
import { DynamicValidatorMessage } from '../../../../shared/dynamic-error/core/dynamic-validator-message.directive';
import { Permission, Role, RoleDetails } from '../../models/role.models';
import { PermissionsService } from '../../services/permissions.service';
import { RolesManageService } from '../../services/roles-manage.service';

@Component({
  selector: 'app-roles-list',
  standalone: true,
  imports: [ReactiveFormsModule, TranslatePipe, DynamicValidatorMessage, HasPermissionDirective, ViewSwitchComponent],
  templateUrl: './roles-list.component.html',
  styleUrl: './roles-list.component.css',
})
export class RolesListComponent {
  private readonly api = inject(RolesManageService);
  private readonly permissionsApi = inject(PermissionsService);
  private readonly translate = inject(TranslateService);
  readonly view = signal<'auto' | 'table' | 'cards'>('auto');
  readonly P = AppPermissions;

  readonly items = signal<Role[]>([]);
  readonly allPermissions = signal<Permission[]>([]);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly search = signal('');
  readonly showModal = signal(false);
  readonly editing = signal<Role | null>(null);
  readonly saving = signal(false);
  readonly formError = signal<string | null>(null);
  readonly pendingDeleteId = signal<string | null>(null);

  readonly showPermsModal = signal(false);
  readonly permsTarget = signal<RoleDetails | null>(null);
  readonly selectedPerms = signal<string[]>([]);
  readonly permsSaving = signal(false);
  readonly permsError = signal<string | null>(null);

  readonly grouped = computed(() => {
    const map = new Map<string, Permission[]>();
    for (const p of this.allPermissions()) {
      const list = map.get(p.resource) ?? [];
      list.push(p);
      map.set(p.resource, list);
    }
    return [...map.entries()].sort(([a], [b]) => a.localeCompare(b));
  });

  readonly form = new FormGroup({
    name: new FormControl<string>('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(64)],
    }),
    description: new FormControl<string>('', {
      nonNullable: true,
      validators: [Validators.maxLength(500)],
    }),
    canEnroll: new FormControl<boolean>(false, { nonNullable: true }),
    canTeach: new FormControl<boolean>(false, { nonNullable: true }),
    canLead: new FormControl<boolean>(false, { nonNullable: true }),
  });

  constructor() {
    this.permissionsApi.list().subscribe({ next: (p) => this.allPermissions.set(p) });
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.api.list(this.search() || undefined).subscribe({
      next: (rows) => {
        this.items.set(rows);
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
    this.load();
  }

  openCreate(): void {
    this.editing.set(null);
    this.form.reset({ name: '', description: '', canEnroll: false, canTeach: false, canLead: false });
    this.formError.set(null);
    this.showModal.set(true);
  }

  openEdit(row: Role): void {
    this.editing.set(row);
    this.form.reset({
      name: row.name,
      description: row.description ?? '',
      canEnroll: row.canEnroll,
      canTeach: row.canTeach,
      canLead: row.canLead,
    });
    this.formError.set(null);
    this.showModal.set(true);
  }

  closeModal(): void {
    this.showModal.set(false);
  }

  submit(): void {
    if (this.form.invalid || this.saving()) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const payload = {
      name: v.name.trim(),
      description: v.description.trim() || null,
      canEnroll: v.canEnroll,
      canTeach: v.canTeach,
      canLead: v.canLead,
    };
    this.saving.set(true);
    this.formError.set(null);
    const req = this.editing()
      ? this.api.update(this.editing()!.id, payload)
      : this.api.create(payload);
    req.subscribe({
      next: () => {
        this.saving.set(false);
        this.showModal.set(false);
        this.load();
      },
      error: (err) => {
        this.formError.set(this.msg(err));
        this.saving.set(false);
      },
    });
  }

  delete(row: Role): void {
    if (this.pendingDeleteId() !== row.id) {
      this.pendingDeleteId.set(row.id);
      return;
    }
    this.pendingDeleteId.set(null);
    this.api.delete(row.id).subscribe({
      next: () => this.load(),
      error: (err) => this.error.set(this.msg(err)),
    });
  }

  openPermissions(row: Role): void {
    this.permsError.set(null);
    this.api.get(row.id).subscribe({
      next: (details) => {
        this.permsTarget.set(details);
        this.selectedPerms.set(details.permissions.map((p) => p.id));
        this.showPermsModal.set(true);
      },
      error: (err) => this.error.set(this.msg(err)),
    });
  }

  togglePerm(id: string, checked: boolean): void {
    this.selectedPerms.update((list) =>
      checked ? [...new Set([...list, id])] : list.filter((x) => x !== id),
    );
  }

  toggleResource(resource: string, checked: boolean): void {
    const ids = (this.grouped().find(([r]) => r === resource)?.[1] ?? []).map((p) => p.id);
    this.selectedPerms.update((list) =>
      checked ? [...new Set([...list, ...ids])] : list.filter((x) => !ids.includes(x)),
    );
  }

  resourceChecked(resource: string): boolean {
    const ids = (this.grouped().find(([r]) => r === resource)?.[1] ?? []).map((p) => p.id);
    return ids.length > 0 && ids.every((id) => this.selectedPerms().includes(id));
  }

  savePermissions(): void {
    const target = this.permsTarget();
    if (!target || this.permsSaving()) return;
    this.permsSaving.set(true);
    this.permsError.set(null);
    this.api.setPermissions(target.id, this.selectedPerms()).subscribe({
      next: () => {
        this.permsSaving.set(false);
        this.showPermsModal.set(false);
        this.load();
      },
      error: (err) => {
        this.permsError.set(this.msg(err));
        this.permsSaving.set(false);
      },
    });
  }

  private msg(err: unknown): string {
    const m = extractApiErrorMessage(err);
    return m.startsWith('common.') ? this.translate.instant(m) : m;
  }
}



