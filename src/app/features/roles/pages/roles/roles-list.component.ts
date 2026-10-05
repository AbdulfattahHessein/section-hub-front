import { Component, inject, signal } from '@angular/core';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { ViewSwitchComponent } from '../../../../shared/view-switch/view-switch.component';
import { HasPermissionDirective } from '../../../../core/auth/has-permission.directive';
import { AppPermissions } from '../../../../core/auth/permissions';
import { extractApiErrorMessage } from '../../../../core/api/api-error';
import { Role } from '../../models/role.models';
import { RolesManageService } from '../../services/roles-manage.service';
import { RoleTableComponent } from '../../components/role-table/role-table.component';
import { RoleCardsComponent } from '../../components/role-cards/role-cards.component';
import {
  RoleFormModalComponent,
  RoleFormValue,
} from '../../components/role-form-modal/role-form-modal.component';
import { RolePermissionsModalComponent } from '../../components/role-permissions-modal/role-permissions-modal.component';

@Component({
  selector: 'app-roles-list',
  standalone: true,
  imports: [
    TranslatePipe,
    HasPermissionDirective,
    ViewSwitchComponent,
    RoleTableComponent,
    RoleCardsComponent,
    RoleFormModalComponent,
    RolePermissionsModalComponent,
  ],
  templateUrl: './roles-list.component.html',
})
export class RolesListComponent {
  private readonly api = inject(RolesManageService);
  private readonly translate = inject(TranslateService);
  readonly view = signal<'auto' | 'table' | 'cards'>('auto');
  readonly P = AppPermissions;

  readonly items = signal<Role[]>([]);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly search = signal('');
  readonly showModal = signal(false);
  readonly editing = signal<Role | null>(null);
  readonly saving = signal(false);
  readonly formError = signal<string | null>(null);

  readonly showPermsModal = signal(false);
  readonly permsTarget = signal<Role | null>(null);

  constructor() {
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
    this.formError.set(null);
    this.showModal.set(true);
  }

  openEdit(row: Role): void {
    this.editing.set(row);
    this.formError.set(null);
    this.showModal.set(true);
  }

  closeModal(): void {
    this.showModal.set(false);
  }

  submit(value: RoleFormValue): void {
    if (this.saving()) return;
    const payload = {
      name: value.name.trim(),
      description: value.description.trim() || null,
      canEnroll: value.canEnroll,
      canTeach: value.canTeach,
      canLead: value.canLead,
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
    this.api.delete(row.id).subscribe({
      next: () => this.load(),
      error: (err) => this.error.set(this.msg(err)),
    });
  }

  openPermissions(row: Role): void {
    this.permsTarget.set(row);
    this.showPermsModal.set(true);
  }

  private msg(err: unknown): string {
    const m = extractApiErrorMessage(err);
    return m.startsWith('common.') ? this.translate.instant(m) : m;
  }
}
