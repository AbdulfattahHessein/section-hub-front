import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { AppPermissions } from '../../../../core/auth/permissions';
import { StatCardComponent } from '../../../../shared/stat-card/stat-card.component';
import { ViewSwitchComponent } from '../../../../shared/view-switch/view-switch.component';
import { PermissionCardsComponent } from '../../components/permission-cards/permission-cards.component';
import { PermissionFiltersComponent } from '../../components/permission-filters/permission-filters.component';
import {
  PermissionFormModalComponent,
  PermissionFormValue,
} from '../../components/permission-form-modal/permission-form-modal.component';
import { PermissionTableComponent } from '../../components/permission-table/permission-table.component';
import { Permission, PermissionStats } from '../../models/role.models';
import { PermissionsService } from '../../services/permissions.service';

@Component({
  selector: 'app-permissions-list',

  imports: [
    TranslatePipe,
    ViewSwitchComponent,
    StatCardComponent,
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
  readonly search = signal('');
  readonly filterResource = signal<string | null>(null);
  readonly filterAction = signal<string | null>(null);
  readonly stats = signal<PermissionStats | null>(null);
  readonly statsLoading = signal(false);

  readonly resources = computed(() => [...new Set(this.items().map((p) => p.resource))].sort());

  readonly showModal = signal(false);
  readonly editing = signal<Permission | null>(null);
  readonly saving = signal(false);

  constructor() {
    this.loadStats();
    effect(() => {
      this.search();
      this.filterResource();
      this.filterAction();
      untracked(() => this.load());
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
      next: (s) => {
        this.stats.set(s);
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

  /** Clicking a card toggles its action filter. */
  toggleActionFilter(action: string) {
    this.filterAction.update((v) => (v === action ? null : action));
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
        this.items.set(rows);
        this.loading.set(false);
        // Keep the resource filter valid after reload.
        const fr = this.filterResource();
        if (fr && !this.resources().includes(fr)) {
          this.filterResource.set(null);
        }
      },
      error: (err) => {
        this.loading.set(false);
      },
    });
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
      error: (err) => {
        this.saving.set(false);
      },
    });
  }
}
