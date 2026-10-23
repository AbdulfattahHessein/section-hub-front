import { Component, OnInit, computed, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslatePipe } from '@ngx-translate/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { Dialog } from '@openng/optimus-ui/dialog';
import { Tag } from '@openng/optimus-ui/tag';
import { PermissionResourcePipe } from '../../../../shared/pipes/permission-resource.pipe';
import { Permission, RoleDetails } from '../../models/role.models';
import { PermissionsService } from '../../services/permissions.service';
import { RolesManageService } from '../../services/roles-manage.service';

/** Permission matrix for one role. Loads details, owns selection + save. */
@Component({
  selector: 'app-role-permissions-modal',
  imports: [
    FormsModule,
    TranslatePipe,
    ButtonDirective,
    Checkbox,
    Dialog,
    Tag,
    PermissionResourcePipe,
  ],
  templateUrl: './role-permissions-modal.component.html',
})
export class RolePermissionsModalComponent implements OnInit {
  private readonly api = inject(RolesManageService);
  private readonly permissionsApi = inject(PermissionsService);

  readonly roleId = input.required<string>();
  readonly roleName = input.required<string>();

  readonly closed = output<void>();
  readonly changed = output<void>();

  protected readonly target = signal<RoleDetails | null>(null);
  protected readonly allPermissions = signal<Permission[]>([]);
  protected readonly selected = signal<string[]>([]);
  protected readonly saving = signal(false);

  protected readonly grouped = computed(() => {
    const map = new Map<string, Permission[]>();
    for (const p of this.allPermissions()) {
      const list = map.get(p.resource) ?? [];
      list.push(p);
      map.set(p.resource, list);
    }
    return [...map.entries()].sort(([a], [b]) => a.localeCompare(b));
  });

  ngOnInit() {
    this.permissionsApi.list().subscribe({
      next: (p) => this.allPermissions.set(p),
    });
    this.api.get(this.roleId()).subscribe({
      next: (details) => {
        this.target.set(details);
        this.selected.set(details.permissions.map((p) => p.id));
      },
    });
  }

  togglePerm(id: string, checked: boolean) {
    this.selected.update((list) =>
      checked ? [...new Set([...list, id])] : list.filter((x) => x !== id),
    );
  }

  toggleResource(resource: string, checked: boolean) {
    const ids = (this.grouped().find(([r]) => r === resource)?.[1] ?? []).map((p) => p.id);
    this.selected.update((list) =>
      checked ? [...new Set([...list, ...ids])] : list.filter((x) => !ids.includes(x)),
    );
  }

  resourceChecked(resource: string) {
    const ids = (this.grouped().find(([r]) => r === resource)?.[1] ?? []).map((p) => p.id);
    return ids.length > 0 && ids.every((id) => this.selected().includes(id));
  }

  save() {
    const target = this.target();
    if (!target || this.saving()) return;
    this.saving.set(true);
    this.api.setPermissions(target.id, this.selected()).subscribe({
      next: () => {
        this.saving.set(false);
        this.changed.emit();
        this.closed.emit();
      },
      error: () => {
        this.saving.set(false);
      },
    });
  }

  protected onVisibleChange(visible: boolean) {
    if (!visible) this.closed.emit();
  }
}
