import { Component, input, output } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

@Component({
  selector: 'app-permission-filters',
  standalone: true,
  imports: [TranslatePipe],
  templateUrl: './permission-filters.component.html',
})
export class PermissionFiltersComponent {
  readonly search = input<string>('');
  readonly filterResource = input<string>('');
  readonly resources = input.required<string[]>();

  readonly searchChange = output<string>();
  readonly filterResourceChange = output<string>();
}
