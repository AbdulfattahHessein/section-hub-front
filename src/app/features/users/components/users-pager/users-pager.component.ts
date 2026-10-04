import { Component, input, output } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

@Component({
  selector: 'app-users-pager',
  standalone: true,
  imports: [TranslatePipe],
  templateUrl: './users-pager.component.html',
})
export class UsersPagerComponent {
  readonly totalCount = input<number>(0);
  readonly page = input<number>(1);
  readonly totalPages = input<number>(1);

  readonly prev = output<void>();
  readonly next = output<void>();
}
