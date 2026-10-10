import { Component, effect, inject, signal, untracked } from '@angular/core';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import type { Observable } from 'rxjs';
import { HasPermissionDirective } from '../../../../core/auth/has-permission.directive';
import { AppPermissions } from '../../../../core/auth/permissions';
import { SearchClearDirective } from '../../../../shared/search-clear/search-clear.directive';
import { ViewSwitchComponent } from '../../../../shared/view-switch/view-switch.component';
import { RoleCardsComponent } from '../../components/role-cards/role-cards.component';
import {
  RoleFormModalComponent,
  RoleFormValue,
} from '../../components/role-form-modal/role-form-modal.component';
import { RolePermissionsModalComponent } from '../../components/role-permissions-modal/role-permissions-modal.component';
import { RoleTableComponent } from '../../components/role-table/role-table.component';
import { Role } from '../../models/role.models';
import { RolesManageService } from '../../services/roles-manage.service';

@Component({
  selector: 'app-roles-list',

  imports: [
    TranslatePipe,
    HasPermissionDirective,
    ViewSwitchComponent,
    SearchClearDirective,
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
  readonly search = signal('');
  readonly showModal = signal(false);
  readonly editing = signal<Role | null>(null);
  readonly saving = signal(false);

  readonly showPermsModal = signal(false);
  readonly permsTarget = signal<Role | null>(null);

  constructor() {
    effect(() => {
      this.search();
      untracked(() => this.load());
    });
  }

  load() {
    this.loading.set(true);
    this.api.list(this.search() || undefined).subscribe({
      next: (rows) => {
        this.items.set(rows);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
      },
    });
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
    this.saving.set(true);
    const req: Observable<unknown> = this.editing()
      ? this.api.update(this.editing()!.id, payload)
      : this.api.create(payload);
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

  delete(row: Role) {
    this.api.delete(row.id).subscribe({
      next: () => this.load(),
    });
  }

  openPermissions(row: Role) {
    this.permsTarget.set(row);
    this.showPermsModal.set(true);
  }
}
