import { Component, input } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { TeachingLoadRow } from '../../models/section.models';

@Component({
  selector: 'app-load-cards',
  standalone: true,
  imports: [TranslatePipe],
  templateUrl: './load-cards.component.html',
})
export class LoadCardsComponent {
  readonly rows = input.required<TeachingLoadRow[]>();
}
