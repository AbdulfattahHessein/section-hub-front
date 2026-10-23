import { Component, computed, inject, input, model } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { IconField } from '@openng/optimus-ui/iconfield';
import { InputIcon } from '@openng/optimus-ui/inputicon';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Select } from '@openng/optimus-ui/select';
import { PERMISSION_RESOURCE_KEYS } from '../../../../shared/pipes/permission-resource.pipe';

/** Search + resource/action dropdowns. Values stay `null` when a filter is off. */
@Component({
  selector: 'app-permission-filters',
  imports: [FormsModule, TranslatePipe, IconField, InputIcon, InputText, Select],
  templateUrl: './permission-filters.component.html',
})
export class PermissionFiltersComponent {
  private readonly translate = inject(TranslateService);

  /** Labels are resolved with `instant`, so re-run when a file lands. */
  private readonly langChanged = toSignal(this.translate.onLangChange, { initialValue: null });

  readonly search = model<string>('');
  readonly filterResource = model<string | null>(null);
  readonly filterAction = model<string | null>(null);
  readonly resources = input.required<string[]>();

  readonly resourceOptions = computed(() => {
    this.langChanged();
    return this.resources().map((resource) => ({
      value: resource,
      label: PERMISSION_RESOURCE_KEYS[resource]
        ? this.translate.instant(PERMISSION_RESOURCE_KEYS[resource])
        : resource,
    }));
  });

  readonly actionOptions = computed(() => {
    this.langChanged();
    return [
      { value: 'view', label: this.translate.instant('roles.stats.view') },
      { value: 'create', label: this.translate.instant('roles.stats.create') },
      { value: 'update', label: this.translate.instant('roles.stats.update') },
      { value: 'delete', label: this.translate.instant('roles.stats.delete') },
    ];
  });
}
