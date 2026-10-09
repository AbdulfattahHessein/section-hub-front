import { Component, computed, input, model } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { SelectComponent } from '../../../../shared/select/select.component';

@Component({
  selector: 'app-permission-filters',

  imports: [TranslatePipe, SelectComponent],
  templateUrl: './permission-filters.component.html',
})
export class PermissionFiltersComponent {
  readonly search = model<string>('');
  readonly filterResource = model<string | null>(null);
  readonly resources = input.required<string[]>();

  readonly resourceOptions = computed(() =>
    this.resources().map((r) => ({ value: r, label: r })),
  );
}
