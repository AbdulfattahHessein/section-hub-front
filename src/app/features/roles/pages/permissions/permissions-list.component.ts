import { Component, computed, inject, signal } from '@angular/core';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { ViewSwitchComponent } from '../../../../shared/view-switch/view-switch.component';
import { AppPermissions } from '../../../../core/auth/permissions';
import { extractApiErrorMessage } from '../../../../core/api/api-error';
import { Permission } from '../../models/role.models';
import { PermissionsService } from '../../services/permissions.service';
import { PermissionFiltersComponent } from '../../components/permission-filters/permission-filters.component';
import { PermissionTableComponent } from '../../components/permission-table/permission-table.component';
import { PermissionCardsComponent } from '../../components/permission-cards/permission-cards.component';
import {
  PermissionFormModalComponent,
  PermissionFormValue,
} from '../../components/permission-form-modal/permission-form-modal.component';

@Component({
  selector: 'app-permissions-list',
  standalone: true,
  imports: [
    TranslatePipe,
    ViewSwitchComponent,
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
  readonly view = signal<'auto' | 'table' | 'cards'>('auto');
  readonly P = AppPermissions;

  readonly items = signal<Permission[]>([]);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly search = signal('');
  readonly filterResource = signal('');

  readonly resources = computed(() => [...new Set(this.items().map((p) => p.resource))].sort());

  readonly showModal = signal(false);
  readonly editing = signal<Permission | null>(null);
  readonly saving = signal(false);
  readonly formError = signal<string | null>(null);

  constructor() {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.api.list(this.search() || undefined, this.filterResource() || undefined).subscribe({
      next: (rows) => {
        this.items.set(rows);
        this.loading.set(false);
        // Keep the resource filter valid after reload.
        if (this.filterResource() && !this.resources().includes(this.filterResource())) {
          this.filterResource.set('');
        }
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

  onFilterResource(value: string): void {
    this.filterResource.set(value);
    this.load();
  }

  openEdit(row: Permission): void {
    this.editing.set(row);
    this.formError.set(null);
    this.showModal.set(true);
  }

  closeModal(): void {
    this.showModal.set(false);
  }

  submit(value: PermissionFormValue): void {
    const target = this.editing();
    if (!target || this.saving()) return;
    this.saving.set(true);
    this.formError.set(null);
    this.api.update(target.id, value.displayName, value.resource, value.action).subscribe({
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

  private msg(err: unknown): string {
    const m = extractApiErrorMessage(err);
    return m.startsWith('common.') ? this.translate.instant(m) : m;
  }
}
