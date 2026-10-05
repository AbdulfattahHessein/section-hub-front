import { Component, input, output } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

@Component({
  selector: 'app-pager',
  standalone: true,
  imports: [TranslatePipe],
  templateUrl: './pager.component.html',
})
export class PagerComponent {
  readonly totalCount = input.required<number>();
  readonly page = input.required<number>();
  readonly totalPages = input.required<number>();

  readonly prev = output<void>();
  readonly next = output<void>();
}
