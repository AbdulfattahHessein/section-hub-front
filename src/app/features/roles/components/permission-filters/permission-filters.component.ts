import { Component, computed, input, model } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { SelectComponent } from '../../../../shared/select/select.component';
import { PERMISSION_RESOURCE_KEYS } from '../../../../shared/pipes/permission-resource.pipe';

@Component({
  selector: 'app-permission-filters',

  imports: [TranslatePipe, SelectComponent],
  templateUrl: './permission-filters.component.html',
})
export class PermissionFiltersComponent {
  readonly search = model<string>('');
  readonly filterResource = model<string | null>(null);
  readonly filterAction = model<string | null>(null);
  readonly resources = input.required<string[]>();

  readonly resourceOptions = computed(() =>
    this.resources().map((r) => ({
      value: r,
      label: r,
      ...(PERMISSION_RESOURCE_KEYS[r] ? { labelKey: PERMISSION_RESOURCE_KEYS[r] } : {}),
    })),
  );

  readonly actionOptions = [
    { value: 'view', label: 'View', labelKey: 'roles.stats.view' },
    { value: 'create', label: 'Create', labelKey: 'roles.stats.create' },
    { value: 'update', label: 'Update', labelKey: 'roles.stats.update' },
    { value: 'delete', label: 'Delete', labelKey: 'roles.stats.delete' },
  ];
}
