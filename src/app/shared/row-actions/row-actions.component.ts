import { Component, input, output } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

@Component({
  selector: 'app-row-actions',
  standalone: true,
  imports: [TranslatePipe],
  templateUrl: './row-actions.component.html',
})
export class RowActionsComponent {
  readonly opened = input<boolean>(false);

  readonly toggled = output<void>();
}
