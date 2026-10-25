import { Component, input } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { Skeleton } from '@openng/optimus-ui/skeleton';

/** Loading / hint / empty / total wrapper around a results table. */
@Component({
  selector: 'app-search-results',
  imports: [TranslatePipe, Skeleton],
  templateUrl: './search-results.component.html',
})
export class SearchResultsComponent {
  readonly loading = input.required<boolean>();
  readonly searched = input.required<boolean>();
  readonly count = input.required<number>();
}
